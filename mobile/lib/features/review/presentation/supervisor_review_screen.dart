import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:uuid/uuid.dart';

import '../../../core/database/database_provider.dart';
import '../../../core/database/survey_database.dart';
import '../../../core/network/api_client.dart';
import '../../../core/design/tokens.dart';
import '../../../features/auth/presentation/auth_notifier.dart';
import '../domain/audit_event.dart';

class ReviewQueueItem {
  final String classificationId;
  final String surveyId;
  final String relevance;
  final String sentiment;
  final String topic;
  final String evidenceText;
  final int startMs;
  final int endMs;
  final double confidence;
  final String reviewStatus;
  final String surveyorId;
  final String? fraudLevel;
  final List<String>? fraudReasons;

  const ReviewQueueItem({
    required this.classificationId,
    required this.surveyId,
    required this.relevance,
    required this.sentiment,
    required this.topic,
    required this.evidenceText,
    required this.startMs,
    required this.endMs,
    required this.confidence,
    required this.reviewStatus,
    required this.surveyorId,
    this.fraudLevel,
    this.fraudReasons,
  });
}

class SupervisorReviewScreen extends StatefulWidget {
  final List<ReviewQueueItem> items;
  final Future<void> Function(
    String classificationId,
    String field,
    String newValue,
    String reason,
  )?
  onCorrect;
  final SurveyDatabase? database;

  const SupervisorReviewScreen({
    super.key,
    this.items = const [],
    this.onCorrect,
    this.database,
  });

  @override
  State<SupervisorReviewScreen> createState() => _SupervisorReviewScreenState();
}

class _SupervisorReviewScreenState extends State<SupervisorReviewScreen> {
  late List<ReviewQueueItem> _queue;
  bool _isLoading = false;

  @override
  void initState() {
    super.initState();
    _queue = widget.items.isNotEmpty
        ? List.from(widget.items)
        : _getDefaultReviewItems();

    if (widget.items.isEmpty) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        _loadBackendQueue();
      });
    }
  }

  Future<void> _loadBackendQueue() async {
    if (!mounted) return;
    setState(() => _isLoading = true);
    try {
      final container = ProviderScope.containerOf(context, listen: false);
      final apiClient = container.read(apiClientProvider);
      final items = await apiClient.getReviewQueue();
      if (items != null && items.isNotEmpty && mounted) {
        setState(() {
          _queue = items
              .map(
                (json) => ReviewQueueItem(
                  classificationId:
                      json['classification_id'] as String? ?? 'cls-unknown',
                  surveyId: json['survey_id'] as String? ?? 'srv-unknown',
                  relevance: json['relevance'] as String? ?? 'relevant',
                  sentiment: json['sentiment'] as String? ?? 'neutral',
                  topic: json['topic'] as String? ?? 'General Civic',
                  evidenceText: (json['evidence_text'] ?? json['evidenceText'])
                          as String? ??
                      '',
                  startMs: (json['start_ms'] as num?)?.toInt() ?? 0,
                  endMs: (json['end_ms'] as num?)?.toInt() ?? 5000,
                  confidence: (json['confidence'] as num?)?.toDouble() ?? 0.85,
                  reviewStatus:
                      json['review_status'] as String? ?? 'needs_review',
                  surveyorId: json['surveyor_id'] as String? ?? 'field-01',
                ),
              )
              .toList();
        });
      }
    } catch (_) {}
    if (mounted) setState(() => _isLoading = false);
  }

  void _showCorrectionDialog(ReviewQueueItem item) {
    final topicController = TextEditingController(text: item.topic);
    final reasonController = TextEditingController();

    showDialog(
      context: context,
      builder: (dialogCtx) {
        return AlertDialog(
          backgroundColor: AppColors.surfaceCard,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(AppRadii.card),
          ),
          title: const Text(
            'Supervisor Correction (F7)',
            style: TextStyle(
              fontWeight: FontWeight.bold,
              fontSize: 17,
              color: AppColors.textPrimary,
            ),
          ),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: AppColors.surfaceSubtle,
                  borderRadius: BorderRadius.circular(AppRadii.xs),
                  border: Border.all(color: AppColors.borderHairline),
                ),
                child: Text(
                  'Original: "${item.evidenceText}"',
                  style: const TextStyle(
                    fontStyle: FontStyle.italic,
                    fontSize: 13,
                    color: AppColors.textPrimary,
                  ),
                ),
              ),
              const SizedBox(height: AppSpacing.md),
              TextField(
                controller: topicController,
                decoration: const InputDecoration(
                  labelText: 'Corrected Civic Topic',
                ),
              ),
              const SizedBox(height: AppSpacing.sm),
              TextField(
                controller: reasonController,
                decoration: const InputDecoration(
                  labelText: 'Audit Reason for Correction',
                ),
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(dialogCtx),
              child: const Text(
                'Cancel',
                style: TextStyle(color: AppColors.textSecondary),
              ),
            ),
            ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.primaryForest,
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(AppRadii.button),
                ),
              ),
              onPressed: () async {
                final newTopic = topicController.text.trim();
                final reason = reasonController.text.trim();
                if (newTopic.isNotEmpty && reason.isNotEmpty) {
                  ProviderContainer? container;
                  try {
                    container =
                        ProviderScope.containerOf(context, listen: false);
                  } catch (_) {}

                  await _recordCorrectionAudit(item, newTopic, reason);

                  if (widget.onCorrect != null) {
                    await widget.onCorrect!(
                      item.classificationId,
                      'topic',
                      newTopic,
                      reason,
                    );
                  } else if (container != null) {
                    try {
                      final apiClient = container.read(apiClientProvider);
                      await apiClient.correctClassification(
                        classificationId: item.classificationId,
                        fieldChanged: 'topic',
                        newValue: newTopic,
                        oldValue: item.topic,
                        reason: reason,
                      );
                    } catch (_) {}
                  }
                  if (mounted) {
                    setState(() {
                      _queue.removeWhere(
                        (q) => q.classificationId == item.classificationId,
                      );
                    });
                  }
                  if (dialogCtx.mounted) {
                    Navigator.pop(dialogCtx);
                  }
                }
              },
              child: const Text('Save Correction & Audit Log'),
            ),
          ],
        );
      },
    );
  }

  Future<void> _recordCorrectionAudit(
    ReviewQueueItem item,
    String newTopic,
    String reason,
  ) async {
    try {
      SurveyDatabase? db = widget.database;
      String actorId = 'usr-supervisor-01';

      if (db == null) {
        try {
          final container = ProviderScope.containerOf(context, listen: false);
          db = container.read(surveyDatabaseProvider);
          actorId =
              container.read(authProvider).user?.id ?? 'usr-supervisor-01';
        } catch (_) {}
      }

      if (db != null) {
        await db.recordAuditEvent(
          AuditEvent(
            eventId: const Uuid().v4(),
            eventType: 'classification_corrected',
            actorId: actorId,
            targetId: item.classificationId,
            fieldName: 'topic',
            oldValue: item.topic,
            newValue: newTopic,
            reason: reason,
            createdAt: DateTime.now().toUtc(),
          ),
        );
      }
    } catch (_) {}
  }

  void _showAuditHistory() async {
    SurveyDatabase? db = widget.database;
    if (db == null) {
      try {
        final container = ProviderScope.containerOf(context, listen: false);
        db = container.read(surveyDatabaseProvider);
      } catch (_) {}
    }

    final events = db != null ? await db.getAuditEvents() : <AuditEvent>[];

    if (!mounted) return;

    showModalBottomSheet(
      context: context,
      backgroundColor: AppColors.surfaceCard,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(
          top: Radius.circular(AppRadii.hero),
        ),
      ),
      builder: (ctx) {
        return Container(
          padding: const EdgeInsets.all(AppSpacing.lg),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(6),
                    decoration: const BoxDecoration(
                      color: AppColors.primarySoft,
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(
                      Icons.fact_check,
                      color: AppColors.primaryForest,
                      size: 20,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Text(
                    'Supervisor Correction Audit Trail (${events.length})',
                    style: const TextStyle(
                      fontWeight: FontWeight.bold,
                      fontSize: 16,
                      color: AppColors.textPrimary,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: AppSpacing.md),
              if (events.isEmpty)
                const Padding(
                  padding: EdgeInsets.symmetric(vertical: 24),
                  child: Center(
                    child: Text(
                      'No supervisor corrections on record.',
                      style: TextStyle(color: AppColors.textSecondary),
                    ),
                  ),
                )
              else
                Flexible(
                  child: ListView.separated(
                    shrinkWrap: true,
                    itemCount: events.length,
                    separatorBuilder: (_, _) => const Divider(),
                    itemBuilder: (_, i) {
                      final e = events[i];
                      return ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        leading: const Icon(
                          Icons.edit_note,
                          color: AppColors.primaryForest,
                        ),
                        title: Text(
                          'Topic: "${e.oldValue ?? 'None'}" → "${e.newValue}"',
                          style: const TextStyle(
                            fontWeight: FontWeight.w600,
                            color: AppColors.textPrimary,
                          ),
                        ),
                        subtitle: Text(
                          'Reason: "${e.reason}" • By: ${e.actorId}',
                          style: const TextStyle(
                            fontSize: 12,
                            color: AppColors.textSecondary,
                          ),
                        ),
                      );
                    },
                  ),
                ),
            ],
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.canvasBackground,
      appBar: AppBar(
        title: Text('Supervisor Review Queue (${_queue.length})'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh, color: AppColors.textPrimary),
            tooltip: 'Sync Queue',
            onPressed: _loadBackendQueue,
          ),
          IconButton(
            icon: const Icon(Icons.history, color: AppColors.textPrimary),
            tooltip: 'Audit Trail',
            onPressed: _showAuditHistory,
          ),
        ],
      ),
      body: _isLoading
          ? const Center(
              child: CircularProgressIndicator(color: AppColors.primaryForest),
            )
          : RefreshIndicator(
              color: AppColors.primaryForest,
              onRefresh: _loadBackendQueue,
              child: _queue.isEmpty
                  ? ListView(
                      children: const [
                        SizedBox(height: 100),
                        Center(
                          child: Text(
                            'Review queue empty. All items verified!',
                            style: TextStyle(
                              color: AppColors.textSecondary,
                              fontSize: 14,
                            ),
                          ),
                        ),
                      ],
                    )
                  : ListView.separated(
              padding: const EdgeInsets.all(AppSpacing.md),
              itemCount: _queue.length,
              separatorBuilder: (_, index) =>
                  const SizedBox(height: AppSpacing.xs),
              itemBuilder: (context, index) {
                final item = _queue[index];
                final isLowConfidence = item.confidence < 0.70;

                return Container(
                  decoration: BoxDecoration(
                    color: AppColors.surfaceCard,
                    borderRadius: BorderRadius.circular(AppRadii.card),
                    border: Border.all(color: AppColors.borderHairline),
                    boxShadow: AppShadows.card,
                  ),
                  child: Material(
                    color: Colors.transparent,
                    child: ListTile(
                      contentPadding: const EdgeInsets.symmetric(
                        horizontal: 14,
                        vertical: 8,
                      ),
                      leading: CircleAvatar(
                        radius: 20,
                        backgroundColor: isLowConfidence
                            ? AppColors.statusWarningSoft
                            : AppColors.surfaceSubtle,
                        child: Text(
                          '${(item.confidence * 100).toInt()}%',
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.bold,
                            color: isLowConfidence
                                ? AppColors.statusWarning
                                : AppColors.textPrimary,
                          ),
                        ),
                      ),
                      title: Text(
                        item.evidenceText,
                        style: const TextStyle(
                          fontWeight: FontWeight.bold,
                          fontSize: 14,
                          color: AppColors.textPrimary,
                        ),
                      ),
                      subtitle: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const SizedBox(height: 4),
                          Text(
                            'Topic: ${item.topic} • Relevance: ${item.relevance.toUpperCase()}',
                            style: const TextStyle(
                              fontSize: 12,
                              color: AppColors.textSecondary,
                            ),
                          ),
                          Text(
                            'Surveyor: ${item.surveyorId} • Offset: ${(item.startMs / 1000).toStringAsFixed(1)}s',
                            style: const TextStyle(
                              fontSize: 11,
                              color: AppColors.textMuted,
                            ),
                          ),
                          if (item.fraudLevel != null) ...[
                            const SizedBox(height: 6),
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 8,
                                vertical: 3,
                              ),
                              decoration: BoxDecoration(
                                color: item.fraudLevel == 'high'
                                    ? AppColors.statusErrorSoft
                                    : item.fraudLevel == 'medium'
                                    ? AppColors.statusWarningSoft
                                    : AppColors.surfaceSubtle,
                                borderRadius: BorderRadius.circular(
                                  AppRadii.xs,
                                ),
                                border: Border.all(
                                  color: item.fraudLevel == 'high'
                                      ? AppColors.statusError.withAlpha(120)
                                      : item.fraudLevel == 'medium'
                                      ? AppColors.statusWarning.withAlpha(120)
                                      : AppColors.borderHairline,
                                ),
                              ),
                              child: Text(
                                'FRAUD RISK: ${item.fraudLevel!.toUpperCase()}',
                                style: TextStyle(
                                  fontSize: 10,
                                  fontWeight: FontWeight.bold,
                                  color: item.fraudLevel == 'high'
                                      ? AppColors.statusError
                                      : item.fraudLevel == 'medium'
                                      ? AppColors.statusWarning
                                      : AppColors.textPrimary,
                                ),
                              ),
                            ),
                          ],
                        ],
                      ),
                      trailing: ElevatedButton.icon(
                        icon: const Icon(Icons.edit, size: 14),
                        label: const Text(
                          'Review',
                          style: TextStyle(fontSize: 12),
                        ),
                        style: ElevatedButton.styleFrom(
                          visualDensity: VisualDensity.compact,
                          backgroundColor: AppColors.primaryForest,
                          foregroundColor: Colors.white,
                          elevation: 0,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(
                              AppRadii.button,
                            ),
                          ),
                        ),
                        onPressed: () => _showCorrectionDialog(item),
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
    );
  }

  static List<ReviewQueueItem> _getDefaultReviewItems() {
    return const [
      ReviewQueueItem(
        classificationId: 'rev-01',
        surveyId: 'srv-001',
        relevance: 'relevant',
        sentiment: 'negative',
        topic: 'Sanitation',
        evidenceText: 'Garbage bins are overflowing and not cleared for days.',
        startMs: 1200,
        endMs: 4800,
        confidence: 0.62,
        reviewStatus: 'pending',
        surveyorId: 'usr-surveyor-01',
        fraudLevel: 'medium',
        fraudReasons: ['RAPID_DISPATCH'],
      ),
    ];
  }
}
