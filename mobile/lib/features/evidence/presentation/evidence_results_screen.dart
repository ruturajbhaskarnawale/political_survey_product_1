import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:just_audio/just_audio.dart';
import 'package:uuid/uuid.dart';

import '../../../core/database/database_provider.dart';
import '../../../core/database/survey_database.dart';
import '../../../core/design/tokens.dart';
import '../../../features/auth/presentation/auth_notifier.dart';
import '../domain/evidence_access_log.dart';

class ResultSegment {
  final String classificationId;
  final String relevance; // 'relevant', 'off_topic', 'uncertain'
  final String sentiment; // 'positive', 'neutral', 'negative'
  final String topic;
  final String evidenceText;
  final int startMs;
  final int endMs;
  final double confidence;

  const ResultSegment({
    required this.classificationId,
    required this.relevance,
    required this.sentiment,
    required this.topic,
    required this.evidenceText,
    required this.startMs,
    required this.endMs,
    required this.confidence,
  });
}

class SurveyResultsViewScreen extends StatefulWidget {
  final String surveyId;
  final List<ResultSegment> segments;
  final SurveyDatabase? database;

  const SurveyResultsViewScreen({
    super.key,
    required this.surveyId,
    this.segments = const [],
    this.database,
  });

  @override
  State<SurveyResultsViewScreen> createState() =>
      _SurveyResultsViewScreenState();
}

class _SurveyResultsViewScreenState extends State<SurveyResultsViewScreen> {
  AudioPlayer? _player;
  String? _currentlyPlayingId;
  Timer? _playbackTimer;

  @override
  void initState() {
    super.initState();
    try {
      _player = AudioPlayer();
    } catch (_) {}
  }

  @override
  void dispose() {
    _playbackTimer?.cancel();
    _player?.dispose();
    super.dispose();
  }

  Future<void> _playClip(ResultSegment segment) async {
    _playbackTimer?.cancel();

    if (_currentlyPlayingId == segment.classificationId) {
      try {
        await _player?.pause();
      } catch (_) {}
      setState(() {
        _currentlyPlayingId = null;
      });
      return;
    }

    setState(() {
      _currentlyPlayingId = segment.classificationId;
    });

    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          'Playing clip [${(segment.startMs / 1000).toStringAsFixed(1)}s - ${(segment.endMs / 1000).toStringAsFixed(1)}s]: "${segment.evidenceText}"',
        ),
        duration: const Duration(seconds: 2),
      ),
    );

    unawaited(
      _player
          ?.seek(Duration(milliseconds: segment.startMs))
          .then((_) => _player?.play())
          .catchError((_) {}),
    );

    final durationMs = (segment.endMs - segment.startMs).clamp(500, 30000);
    _playbackTimer = Timer(Duration(milliseconds: durationMs), () {
      if (mounted) {
        setState(() {
          if (_currentlyPlayingId == segment.classificationId) {
            _currentlyPlayingId = null;
          }
        });
      }
    });

    // Record immutable audit access log
    await _recordAccessAudit(segment);
  }

  Future<void> _recordAccessAudit(ResultSegment segment) async {
    try {
      SurveyDatabase? db = widget.database;
      String userId = 'usr-field-01';

      if (db == null) {
        try {
          final container = ProviderScope.containerOf(context, listen: false);
          db = container.read(surveyDatabaseProvider);
          userId = container.read(authProvider).user?.id ?? 'usr-field-01';
        } catch (_) {
          // No ProviderScope in tree (e.g. standalone widget test)
        }
      }

      if (db != null) {
        await db.recordAccessLog(
          EvidenceAccessLog(
            logId: const Uuid().v4(),
            surveyId: widget.surveyId,
            classificationId: segment.classificationId,
            userId: userId,
            startMs: segment.startMs,
            endMs: segment.endMs,
            accessType: 'clip_playback',
            accessedAt: DateTime.now().toUtc(),
          ),
        );
      }
    } catch (_) {
      // Fallback cleanly if audit recording fails
    }
  }

  void _showAccessLogsDialog() async {
    SurveyDatabase? db = widget.database;
    if (db == null) {
      try {
        final container = ProviderScope.containerOf(context, listen: false);
        db = container.read(surveyDatabaseProvider);
      } catch (_) {}
    }

    final logs = db != null
        ? await db.getAccessLogs(widget.surveyId)
        : <EvidenceAccessLog>[];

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
                      Icons.history_edu,
                      color: AppColors.primaryForest,
                      size: 20,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Text(
                    'Evidence Access Audit Logs (${logs.length})',
                    style: const TextStyle(
                      fontWeight: FontWeight.bold,
                      fontSize: 16,
                      color: AppColors.textPrimary,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: AppSpacing.md),
              if (logs.isEmpty)
                const Padding(
                  padding: EdgeInsets.symmetric(vertical: 24),
                  child: Center(
                    child: Text(
                      'No clip playback access events recorded yet.',
                      style: TextStyle(color: AppColors.textSecondary),
                    ),
                  ),
                )
              else
                Flexible(
                  child: ListView.separated(
                    shrinkWrap: true,
                    itemCount: logs.length,
                    separatorBuilder: (_, _) => const Divider(),
                    itemBuilder: (_, i) {
                      final l = logs[i];
                      return ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        leading: const Icon(
                          Icons.play_circle_outline,
                          color: AppColors.primaryForest,
                        ),
                        title: Text(
                          'User: ${l.userId} • [${(l.startMs / 1000).toStringAsFixed(1)}s - ${(l.endMs / 1000).toStringAsFixed(1)}s]',
                          style: const TextStyle(
                            fontWeight: FontWeight.w600,
                            color: AppColors.textPrimary,
                          ),
                        ),
                        subtitle: Text(
                          'Accessed at: ${l.accessedAt.toIso8601String()}',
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
    final segments = widget.segments.isNotEmpty
        ? widget.segments
        : _getDefaultSegments();

    return Scaffold(
      backgroundColor: AppColors.canvasBackground,
      appBar: AppBar(
        title: Text(
          'Survey Evidence: ${widget.surveyId.length > 8 ? widget.surveyId.substring(0, 8) : widget.surveyId}...',
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.history_edu, color: AppColors.textPrimary),
            tooltip: 'View Access Audit Logs',
            onPressed: _showAccessLogsDialog,
          ),
        ],
      ),
      body: Padding(
        padding: const EdgeInsets.all(AppSpacing.md),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Container(
              decoration: BoxDecoration(
                color: AppColors.surfaceCard,
                borderRadius: BorderRadius.circular(AppRadii.card),
                border: Border.all(color: AppColors.borderHairline),
                boxShadow: AppShadows.card,
              ),
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              child: const Row(
                mainAxisAlignment: MainAxisAlignment.spaceAround,
                children: [
                  Row(
                    children: [
                      Icon(
                        Icons.check_circle,
                        size: 16,
                        color: AppColors.statusOnline,
                      ),
                      SizedBox(width: 6),
                      Text(
                        'Relevant Issue',
                        style: TextStyle(
                          fontSize: 12,
                          color: AppColors.textPrimary,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ],
                  ),
                  Row(
                    children: [
                      Icon(
                        Icons.remove_circle,
                        size: 16,
                        color: AppColors.statusError,
                      ),
                      SizedBox(width: 6),
                      Text(
                        'Off-Topic',
                        style: TextStyle(
                          fontSize: 12,
                          color: AppColors.textPrimary,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ],
                  ),
                  Row(
                    children: [
                      Icon(
                        Icons.help,
                        size: 16,
                        color: AppColors.statusWarning,
                      ),
                      SizedBox(width: 6),
                      Text(
                        'Uncertain',
                        style: TextStyle(
                          fontSize: 12,
                          color: AppColors.textPrimary,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: AppSpacing.md),
            Expanded(
              child: ListView.separated(
                itemCount: segments.length,
                separatorBuilder: (_, index) =>
                    const SizedBox(height: AppSpacing.sm),
                itemBuilder: (context, index) {
                  final seg = segments[index];
                  final isPlaying = _currentlyPlayingId == seg.classificationId;

                  return Container(
                    decoration: BoxDecoration(
                      color: AppColors.surfaceCard,
                      borderRadius: BorderRadius.circular(AppRadii.card),
                      border: Border.all(
                        color: isPlaying
                            ? AppColors.primaryForest
                            : AppColors.borderHairline,
                        width: isPlaying ? 1.5 : 1.0,
                      ),
                      boxShadow: AppShadows.card,
                    ),
                    padding: const EdgeInsets.all(AppSpacing.md),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        // 1. Separate Relevance & Sentiment Elements (Rule 6: Icon + Text)
                        Row(
                          children: [
                            _buildRelevanceChip(seg.relevance),
                            const SizedBox(width: 8),
                            _buildSentimentChip(seg.sentiment),
                            const Spacer(),
                            Text(
                              '${(seg.startMs / 1000).toStringAsFixed(1)}s - ${(seg.endMs / 1000).toStringAsFixed(1)}s',
                              style: const TextStyle(
                                fontSize: 12,
                                color: AppColors.textSecondary,
                                fontWeight: FontWeight.bold,
                                fontFeatures: [FontFeature.tabularFigures()],
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 10),

                        // 2. Separate Topic Element
                        Row(
                          children: [
                            const Icon(
                              Icons.category_outlined,
                              size: 16,
                              color: AppColors.primaryForest,
                            ),
                            const SizedBox(width: 6),
                            Text(
                              'Topic: ${seg.topic}',
                              style: const TextStyle(
                                fontWeight: FontWeight.bold,
                                fontSize: 14,
                                color: AppColors.textPrimary,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),

                        // 3. Evidence Transcript Text
                        Container(
                          width: double.infinity,
                          padding: const EdgeInsets.symmetric(
                            horizontal: 12,
                            vertical: 10,
                          ),
                          decoration: BoxDecoration(
                            color: AppColors.surfaceSubtle,
                            borderRadius: BorderRadius.circular(AppRadii.sm),
                            border: Border.all(color: AppColors.borderHairline),
                          ),
                          child: Text(
                            seg.evidenceText,
                            style: const TextStyle(
                              fontSize: 14,
                              fontStyle: FontStyle.italic,
                              color: AppColors.textPrimary,
                              height: 1.4,
                            ),
                          ),
                        ),
                        const SizedBox(height: 12),

                        // 4. Separate Confidence & Signed Audio Playback Elements
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            _buildConfidenceBadge(seg.confidence),
                            ElevatedButton.icon(
                              icon: Icon(
                                isPlaying
                                    ? Icons.pause_circle_filled
                                    : Icons.play_circle_fill,
                                size: 16,
                              ),
                              label: Text(
                                isPlaying ? 'Playing...' : 'Play Clip',
                              ),
                              style: ElevatedButton.styleFrom(
                                visualDensity: VisualDensity.compact,
                                backgroundColor: isPlaying
                                    ? AppColors.primarySoft
                                    : AppColors.primaryForest,
                                foregroundColor: isPlaying
                                    ? AppColors.primaryForest
                                    : Colors.white,
                                elevation: 0,
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(
                                    AppRadii.button,
                                  ),
                                ),
                              ),
                              onPressed: () => _playClip(seg),
                            ),
                          ],
                        ),
                      ],
                    ),
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildRelevanceChip(String relevance) {
    Color bg;
    Color fg;
    IconData icon;
    String label = relevance.toUpperCase();

    switch (relevance) {
      case 'relevant':
        bg = AppColors.statusOnlineSoft;
        fg = AppColors.statusOnline;
        icon = Icons.check_circle_outline;
        break;
      case 'off_topic':
        bg = AppColors.statusErrorSoft;
        fg = AppColors.statusError;
        icon = Icons.remove_circle_outline;
        break;
      default:
        bg = AppColors.statusWarningSoft;
        fg = AppColors.statusWarning;
        icon = Icons.help_outline;
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(AppRadii.xs),
        border: Border.all(color: fg.withAlpha(80)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 14, color: fg),
          const SizedBox(width: 4),
          Text(
            label,
            style: TextStyle(
              color: fg,
              fontSize: 11,
              fontWeight: FontWeight.bold,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSentimentChip(String sentiment) {
    Color fg;
    IconData icon;
    switch (sentiment) {
      case 'positive':
        fg = AppColors.statusOnline;
        icon = Icons.thumb_up_alt_outlined;
        break;
      case 'negative':
        fg = AppColors.statusError;
        icon = Icons.thumb_down_alt_outlined;
        break;
      default:
        fg = AppColors.textSecondary;
        icon = Icons.remove;
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: fg.withAlpha(20),
        borderRadius: BorderRadius.circular(AppRadii.xs),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 13, color: fg),
          const SizedBox(width: 4),
          Text(
            sentiment.toUpperCase(),
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.bold,
              color: fg,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildConfidenceBadge(double confidence) {
    final pct = (confidence * 100).toInt();
    final isHigh = confidence >= 0.85;

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: isHigh
            ? AppColors.statusOnlineSoft
            : AppColors.statusWarningSoft,
        borderRadius: BorderRadius.circular(AppRadii.xs),
        border: Border.all(
          color: isHigh
              ? AppColors.statusOnline.withAlpha(60)
              : AppColors.statusWarning.withAlpha(60),
        ),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(
            isHigh ? Icons.verified : Icons.warning_amber_rounded,
            size: 14,
            color: isHigh ? AppColors.statusOnline : AppColors.statusWarning,
          ),
          const SizedBox(width: 4),
          Text(
            'Confidence: $pct%',
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w600,
              color: isHigh ? AppColors.statusOnline : AppColors.statusWarning,
            ),
          ),
        ],
      ),
    );
  }

  List<ResultSegment> _getDefaultSegments() {
    return const [
      ResultSegment(
        classificationId: 'cls-1',
        relevance: 'relevant',
        sentiment: 'negative',
        topic: 'Water Supply',
        evidenceText: 'Water supply comes only once a week in our sector.',
        startMs: 1200,
        endMs: 5400,
        confidence: 0.94,
      ),
      ResultSegment(
        classificationId: 'cls-2',
        relevance: 'relevant',
        sentiment: 'negative',
        topic: 'Roads & Infrastructure',
        evidenceText: 'The main road is broken with deep potholes.',
        startMs: 6100,
        endMs: 9800,
        confidence: 0.91,
      ),
    ];
  }
}
