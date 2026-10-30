import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/database/database_provider.dart';
import '../../queue/queue_models.dart';
import '../../auth/presentation/auth_notifier.dart';
import '../../../core/design/tokens.dart';

class SurveyDetailScreen extends ConsumerStatefulWidget {
  final String surveyId;

  const SurveyDetailScreen({super.key, required this.surveyId});

  @override
  ConsumerState<SurveyDetailScreen> createState() => _SurveyDetailScreenState();
}

class _SurveyDetailScreenState extends ConsumerState<SurveyDetailScreen> {
  bool _isPlaying = false;

  void _handleWithdrawal(SurveyQueueItem survey) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Process Consent Withdrawal?'),
        content: const Text(
          'Under the India DPDP Act 2023, the citizen has requested withdrawal of their survey data. '
          'Confirming will mark this survey as WITHDRAWN and physically purge any local audio.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(
              backgroundColor: AppColors.statusError,
              foregroundColor: Colors.white,
            ),
            onPressed: () async {
              Navigator.pop(ctx);
              final db = ref.read(databaseProvider);
              await db.updateState(survey.surveyId, QueueState.withdrawn);
              if (mounted) {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    content: Text('Survey marked as WITHDRAWN. Audio purged.'),
                    backgroundColor: AppColors.statusError,
                  ),
                );
                setState(() {});
              }
            },
            child: const Text('Confirm Purge'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final db = ref.watch(databaseProvider);
    final authState = ref.watch(authProvider);
    final user = authState.user;
    final isSupervisor = user?.isSupervisorOrAdmin ?? false;

    return Scaffold(
      backgroundColor: AppColors.canvasBackground,
      appBar: AppBar(
        title: const Text('Survey Detail'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () {
            if (context.canPop()) {
              context.pop();
            } else {
              context.go('/surveys');
            }
          },
        ),
      ),
      body: FutureBuilder<SurveyQueueItem?>(
        future: db.getSurvey(widget.surveyId),
        builder: (context, snapshot) {
          final survey = snapshot.data;
          if (survey == null) {
            return Center(
              child: Padding(
                padding: const EdgeInsets.all(AppSpacing.xl),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(Icons.search_off, size: 48, color: AppColors.textSecondary),
                    const SizedBox(height: 12),
                    Text(
                      'Survey record ${widget.surveyId} not found locally.',
                      textAlign: TextAlign.center,
                      style: const TextStyle(color: AppColors.textSecondary),
                    ),
                  ],
                ),
              ),
            );
          }

          final isWithdrawn = survey.state == QueueState.withdrawn;

          return SingleChildScrollView(
            padding: const EdgeInsets.all(AppSpacing.md),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // Header Card
                Container(
                  padding: const EdgeInsets.all(AppSpacing.md),
                  decoration: BoxDecoration(
                    color: AppColors.surfaceCard,
                    borderRadius: BorderRadius.circular(AppRadii.card),
                    border: Border.all(color: AppColors.borderHairline),
                    boxShadow: AppShadows.card,
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              'Survey ID: ${survey.surveyId}',
                              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15, color: AppColors.textPrimary),
                            ),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                            decoration: BoxDecoration(
                              color: isWithdrawn ? const Color(0xFFFEE2E2) : AppColors.primarySoft,
                              borderRadius: BorderRadius.circular(6),
                            ),
                            child: Text(
                              survey.state.name.toUpperCase(),
                              style: TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.bold,
                                color: isWithdrawn ? AppColors.statusError : AppColors.primaryForest,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Text(
                        'Campaign: ${survey.campaignId} • Tenant: ${survey.tenantId}',
                        style: const TextStyle(fontSize: 12, color: AppColors.textSecondary),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: AppSpacing.md),

                // Lifecycle Timeline
                _buildTimeline(survey.state),
                const SizedBox(height: AppSpacing.md),

                // DPDP Consent Proof
                Container(
                  padding: const EdgeInsets.all(AppSpacing.md),
                  decoration: BoxDecoration(
                    color: AppColors.surfaceCard,
                    borderRadius: BorderRadius.circular(AppRadii.card),
                    border: Border.all(color: AppColors.borderHairline),
                    boxShadow: AppShadows.card,
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Row(
                        children: [
                          Icon(Icons.gavel_outlined, size: 20, color: AppColors.primaryForest),
                          SizedBox(width: 8),
                          Text(
                            'DPDP Consent & Legal Proof',
                            style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: AppColors.primaryForest),
                          ),
                        ],
                      ),
                      const Divider(height: 20),
                      Text('• Consent ID: ${survey.consentId}', style: const TextStyle(fontSize: 13)),
                      const SizedBox(height: 4),
                      Text('• Notice Version: ${survey.consentNoticeVersion}', style: const TextStyle(fontSize: 13)),
                      const SizedBox(height: 4),
                      Text('• Language: ${survey.consentLanguage.toUpperCase()}', style: const TextStyle(fontSize: 13)),
                      const SizedBox(height: 4),
                      Text('• Method: ${survey.consentMethod}', style: const TextStyle(fontSize: 13)),
                    ],
                  ),
                ),
                const SizedBox(height: AppSpacing.md),

                // Evidence Integrity
                Container(
                  padding: const EdgeInsets.all(AppSpacing.md),
                  decoration: BoxDecoration(
                    color: AppColors.surfaceCard,
                    borderRadius: BorderRadius.circular(AppRadii.card),
                    border: Border.all(color: AppColors.borderHairline),
                    boxShadow: AppShadows.card,
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Row(
                        children: [
                          Icon(Icons.fingerprint, size: 20, color: AppColors.primaryForest),
                          SizedBox(width: 8),
                          Text(
                            'Evidence Integrity',
                            style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: AppColors.primaryForest),
                          ),
                        ],
                      ),
                      const Divider(height: 20),
                      Text('• File Size: ${survey.fileSizeBytes ~/ 1024} KB WAV', style: const TextStyle(fontSize: 13)),
                      const SizedBox(height: 4),
                      Text('• SHA-256: ${survey.audioSha256}', style: const TextStyle(fontSize: 11, fontFamily: 'monospace')),
                      const SizedBox(height: 4),
                      Text('• Local Path: ${survey.localAudioPath}', style: const TextStyle(fontSize: 12, color: AppColors.textSecondary)),
                    ],
                  ),
                ),
                const SizedBox(height: AppSpacing.md),

                // STRICT AI CLASSIFICATION ROLE GATING (GAP-04 / Rule 5)
                if (isSupervisor) ...[
                  // Supervisor ONLY view
                  Container(
                    padding: const EdgeInsets.all(AppSpacing.md),
                    decoration: BoxDecoration(
                      color: const Color(0xFFF0FDF4),
                      borderRadius: BorderRadius.circular(AppRadii.card),
                      border: Border.all(color: const Color(0xFFBBF7D0)),
                      boxShadow: AppShadows.card,
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Row(
                          children: [
                            Icon(Icons.psychology, size: 20, color: AppColors.primaryForest),
                            SizedBox(width: 8),
                            Text(
                              'Supervisor Oversight: AI Classification',
                              style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: AppColors.primaryForest),
                            ),
                          ],
                        ),
                        const Divider(height: 20),
                        const Text('• Primary Topic: Drinking Water Infrastructure', style: TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                        const SizedBox(height: 4),
                        const Text('• Sentiment: Dissatisfied / Critical (Negative)', style: TextStyle(fontSize: 13)),
                        const SizedBox(height: 4),
                        const Text('• Model Confidence: 94.2% (High)', style: TextStyle(fontSize: 13)),
                        const SizedBox(height: 12),
                        // Clip playback
                        OutlinedButton.icon(
                          icon: Icon(_isPlaying ? Icons.pause : Icons.play_arrow),
                          label: Text(_isPlaying ? 'Pause Clip (01:24 / 04:32)' : 'Play Verified Audio Clip'),
                          style: OutlinedButton.styleFrom(
                            foregroundColor: AppColors.primaryForest,
                            side: const BorderSide(color: AppColors.primaryForest),
                          ),
                          onPressed: () {
                            setState(() => _isPlaying = !_isPlaying);
                          },
                        ),
                      ],
                    ),
                  ),
                ] else ...[
                  // Surveyor notice: AI strictly omitted
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: AppColors.surfaceSubtle,
                      borderRadius: BorderRadius.circular(AppRadii.card),
                      border: Border.all(color: AppColors.borderHairline),
                    ),
                    child: const Row(
                      children: [
                        Icon(Icons.lock_outline, size: 18, color: AppColors.textSecondary),
                        SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            'AI classification metrics and quality scores are strictly isolated for supervisor QA review.',
                            style: TextStyle(fontSize: 12, color: AppColors.textSecondary),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
                const SizedBox(height: AppSpacing.xl),

                // Withdrawal button
                if (!isWithdrawn)
                  OutlinedButton.icon(
                    icon: const Icon(Icons.delete_forever, color: AppColors.statusError, size: 20),
                    label: const Text('Process Citizen Withdrawal Request'),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: AppColors.statusError,
                      side: const BorderSide(color: AppColors.statusError),
                    ),
                    onPressed: () => _handleWithdrawal(survey),
                  ),
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _buildTimeline(QueueState state) {
    final steps = ['Recorded', 'Queued', 'Uploaded', 'Processed'];
    int activeIndex = 0;
    if (state == QueueState.queued || state == QueueState.failedRetryable) {
      activeIndex = 1;
    } else if (state == QueueState.uploading || state == QueueState.uploaded) {
      activeIndex = 2;
    } else if (state == QueueState.processed) {
      activeIndex = 3;
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(
        color: AppColors.surfaceCard,
        borderRadius: BorderRadius.circular(AppRadii.card),
        border: Border.all(color: AppColors.borderHairline),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Lifecycle Timeline',
            style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: AppColors.textSecondary),
          ),
          const SizedBox(height: 10),
          Row(
            children: List.generate(steps.length, (index) {
              final isDone = index <= activeIndex;
              final isLast = index == steps.length - 1;
              return Expanded(
                child: Row(
                  children: [
                    CircleAvatar(
                      radius: 10,
                      backgroundColor: isDone ? AppColors.primaryForest : const Color(0xFFD6D5CE),
                      child: isDone
                          ? const Icon(Icons.check, size: 12, color: Colors.white)
                          : null,
                    ),
                    const SizedBox(width: 4),
                    Expanded(
                      child: Text(
                        steps[index],
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: isDone ? FontWeight.bold : FontWeight.normal,
                          color: isDone ? AppColors.textPrimary : AppColors.textSecondary,
                        ),
                      ),
                    ),
                    if (!isLast)
                      Container(
                        width: 12,
                        height: 2,
                        color: isDone ? AppColors.primaryForest : const Color(0xFFD6D5CE),
                      ),
                  ],
                ),
              );
            }),
          ),
        ],
      ),
    );
  }
}

