import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/database/database_provider.dart';
import '../../queue/queue_models.dart';
import '../../queue/domain/sync_daemon_service.dart';
import '../../../core/design/tokens.dart';

class SurveysHubScreen extends ConsumerStatefulWidget {
  const SurveysHubScreen({super.key});

  @override
  ConsumerState<SurveysHubScreen> createState() => _SurveysHubScreenState();
}

class _SurveysHubScreenState extends ConsumerState<SurveysHubScreen> {
  int _selectedSegment = 0; // 0 = Queue, 1 = History

  @override
  Widget build(BuildContext context) {
    final db = ref.watch(databaseProvider);
    final syncDaemon = ref.watch(syncDaemonProvider);

    return Scaffold(
      backgroundColor: AppColors.canvasBackground,
      appBar: AppBar(
        title: const Text('Surveys Hub'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh, color: AppColors.textPrimary),
            tooltip: 'Refresh surveys',
            onPressed: () => setState(() {}),
          ),
        ],
      ),
      body: FutureBuilder<List<SurveyQueueItem>>(
        future: db.getAllSurveys(),
        builder: (context, snapshot) {
          final allSurveys = snapshot.data ?? [];
          final queueSurveys = allSurveys
              .where(
                (s) =>
                    s.state == QueueState.queued ||
                    s.state == QueueState.uploading ||
                    s.state == QueueState.failedRetryable ||
                    s.state == QueueState.failedNeedsAttention ||
                    s.state == QueueState.recorded,
              )
              .toList();

          final historySurveys = allSurveys
              .where(
                (s) =>
                    s.state == QueueState.uploaded ||
                    s.state == QueueState.processed ||
                    s.state == QueueState.withdrawn,
              )
              .toList();

          return Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Segmented Tab Selector
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: AppSpacing.md, vertical: AppSpacing.sm),
                child: Container(
                  padding: const EdgeInsets.all(4),
                  decoration: BoxDecoration(
                    color: const Color(0xFFEBEAE5),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Row(
                    children: [
                      Expanded(
                        child: _buildSegmentButton(
                          label: 'Offline Queue (${queueSurveys.length})',
                          index: 0,
                        ),
                      ),
                      Expanded(
                        child: _buildSegmentButton(
                          label: 'Completed History (${historySurveys.length})',
                          index: 1,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              Expanded(
                child: _selectedSegment == 0
                    ? _buildQueueView(queueSurveys)
                    : _buildHistoryView(historySurveys),
              ),
              if (_selectedSegment == 0 && queueSurveys.isNotEmpty)
                Padding(
                  padding: const EdgeInsets.all(AppSpacing.md),
                  child: SizedBox(
                    height: AppTouchTargets.primaryAction,
                    child: ElevatedButton.icon(
                      icon: syncDaemon.isSyncing
                          ? const SizedBox(
                              width: 18,
                              height: 18,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
                                color: Colors.white,
                              ),
                            )
                          : const Icon(Icons.cloud_upload_outlined, size: 20),
                      label: Text(
                        syncDaemon.isSyncing
                            ? 'Syncing ${queueSurveys.length} Surveys...'
                            : 'Sync All Now (${queueSurveys.length} Pending)',
                        style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                      ),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppColors.primaryForest,
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppRadii.button)),
                      ),
                      onPressed: syncDaemon.isSyncing
                          ? null
                          : () async {
                              await ref.read(syncDaemonProvider.notifier).syncPendingUploads();
                              setState(() {});
                            },
                    ),
                  ),
                ),
            ],
          );
        },
      ),
    );
  }

  Widget _buildSegmentButton({required String label, required int index}) {
    final isSelected = _selectedSegment == index;
    return Material(
      color: isSelected ? Colors.white : Colors.transparent,
      borderRadius: BorderRadius.circular(8),
      elevation: isSelected ? 1 : 0,
      child: InkWell(
        borderRadius: BorderRadius.circular(8),
        onTap: () => setState(() => _selectedSegment = index),
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 10),
          child: Text(
            label,
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 13,
              fontWeight: isSelected ? FontWeight.bold : FontWeight.w500,
              color: isSelected ? AppColors.primaryForest : AppColors.textSecondary,
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildQueueView(List<SurveyQueueItem> surveys) {
    if (surveys.isEmpty) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(AppSpacing.xxl),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                padding: const EdgeInsets.all(AppSpacing.lg),
                decoration: const BoxDecoration(
                  color: AppColors.surfaceCard,
                  shape: BoxShape.circle,
                  boxShadow: AppShadows.card,
                ),
                child: const Icon(
                  Icons.cloud_done_outlined,
                  size: 48,
                  color: AppColors.statusOnline,
                ),
              ),
              const SizedBox(height: AppSpacing.md),
              const Text(
                'All surveys synced to cloud!\nOffline queue is empty.',
                style: TextStyle(
                  color: AppColors.textSecondary,
                  fontSize: 14,
                  fontWeight: FontWeight.w500,
                ),
                textAlign: TextAlign.center,
              ),
            ],
          ),
        ),
      );
    }

    return ListView.separated(
      padding: const EdgeInsets.all(AppSpacing.md),
      itemCount: surveys.length,
      separatorBuilder: (context, index) => const SizedBox(height: AppSpacing.sm),
      itemBuilder: (context, index) {
        final s = surveys[index];
        final isRetryable = s.state == QueueState.failedRetryable;

        return Material(
          color: AppColors.surfaceCard,
          borderRadius: BorderRadius.circular(AppRadii.card),
          elevation: 0.5,
          child: InkWell(
            borderRadius: BorderRadius.circular(AppRadii.card),
            onTap: () => context.push('/surveys/${s.surveyId}'),
            child: Padding(
              padding: const EdgeInsets.all(AppSpacing.md),
              child: Row(
                children: [
                  _buildStateBadge(s.state),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Survey: ${s.surveyId.length > 8 ? s.surveyId.substring(0, 8) : s.surveyId}...',
                          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: AppColors.textPrimary),
                        ),
                        const SizedBox(height: 3),
                        Text(
                          '${s.fileSizeBytes ~/ 1024} KB • ${s.consentLanguage.toUpperCase()}',
                          style: const TextStyle(fontSize: 12, color: AppColors.textSecondary),
                        ),
                      ],
                    ),
                  ),
                  if (isRetryable)
                    TextButton(
                      style: TextButton.styleFrom(
                        foregroundColor: AppColors.primaryForest,
                        backgroundColor: AppColors.primarySoft,
                      ),
                      onPressed: () {
                        ref.read(syncDaemonProvider.notifier).syncPendingUploads();
                      },
                      child: const Text('Retry'),
                    )
                  else
                    const Icon(Icons.arrow_forward_ios, size: 14, color: AppColors.textSecondary),
                ],
              ),
            ),
          ),
        );
      },
    );
  }

  Widget _buildHistoryView(List<SurveyQueueItem> surveys) {
    if (surveys.isEmpty) {
      return const Center(
        child: Text(
          'No completed surveys recorded yet.',
          style: TextStyle(color: AppColors.textSecondary, fontSize: 14),
        ),
      );
    }

    return ListView.separated(
      padding: const EdgeInsets.all(AppSpacing.md),
      itemCount: surveys.length,
      separatorBuilder: (context, index) => const SizedBox(height: AppSpacing.sm),
      itemBuilder: (context, index) {
        final s = surveys[index];
        final isWithdrawn = s.state == QueueState.withdrawn;

        return Material(
          color: AppColors.surfaceCard,
          borderRadius: BorderRadius.circular(AppRadii.card),
          elevation: 0.5,
          child: InkWell(
            borderRadius: BorderRadius.circular(AppRadii.card),
            onTap: () => context.push('/surveys/${s.surveyId}'),
            child: Padding(
              padding: const EdgeInsets.all(AppSpacing.md),
              child: Row(
                children: [
                  CircleAvatar(
                    backgroundColor: isWithdrawn ? const Color(0xFFFEE2E2) : AppColors.primarySoft,
                    child: Icon(
                      isWithdrawn ? Icons.delete_outline : Icons.verified_outlined,
                      color: isWithdrawn ? AppColors.statusError : AppColors.primaryForest,
                      size: 20,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Survey: ${s.surveyId.length > 8 ? s.surveyId.substring(0, 8) : s.surveyId}...',
                          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: AppColors.textPrimary),
                        ),
                        const SizedBox(height: 3),
                        Text(
                          isWithdrawn
                              ? 'CONSENT WITHDRAWN • Audio Shredded'
                              : 'Uploaded & Verified • ${s.consentLanguage.toUpperCase()}',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: isWithdrawn ? FontWeight.bold : FontWeight.normal,
                            color: isWithdrawn ? AppColors.statusError : AppColors.textSecondary,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const Icon(Icons.arrow_forward_ios, size: 14, color: AppColors.textSecondary),
                ],
              ),
            ),
          ),
        );
      },
    );
  }

  Widget _buildStateBadge(QueueState state) {
    Color bg;
    Color fg;
    IconData icon;

    switch (state) {
      case QueueState.uploading:
        bg = AppColors.statusInfoSoft;
        fg = AppColors.statusInfo;
        icon = Icons.cloud_upload_outlined;
        break;
      case QueueState.failedRetryable:
        bg = AppColors.statusWarningSoft;
        fg = AppColors.statusWarning;
        icon = Icons.replay;
        break;
      case QueueState.failedNeedsAttention:
        bg = AppColors.statusErrorSoft;
        fg = AppColors.statusError;
        icon = Icons.error_outline;
        break;
      default:
        bg = AppColors.statusWarningSoft;
        fg = AppColors.statusWarning;
        icon = Icons.schedule;
    }

    return Container(
      padding: const EdgeInsets.all(8),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(8)),
      child: Icon(icon, color: fg, size: 20),
    );
  }
}
