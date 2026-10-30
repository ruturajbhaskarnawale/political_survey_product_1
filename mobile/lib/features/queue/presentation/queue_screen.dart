import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/database/database_provider.dart';
import '../queue_models.dart';
import '../../../core/design/tokens.dart';
import '../../../core/l10n/app_localizations.dart';

class QueueScreen extends ConsumerWidget {
  const QueueScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final db = ref.watch(databaseProvider);
    final l10n = AppLocalizations.of(context);

    return Scaffold(
      backgroundColor: AppColors.canvasBackground,
      appBar: AppBar(
        title: Text(l10n?.offlineSyncQueue ?? 'Offline Sync Queue'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh, color: AppColors.textPrimary),
            tooltip: 'Refresh queue',
            onPressed: () => (context as Element).markNeedsBuild(),
          ),
          IconButton(
            icon: const Icon(Icons.home_outlined, color: AppColors.textPrimary),
            tooltip: 'Go to Home',
            onPressed: () => context.go('/'),
          ),
        ],
      ),
      body: FutureBuilder<List<SurveyQueueItem>>(
        future: db.getAllSurveys(),
        builder: (context, snapshot) {
          final surveys = snapshot.data ?? [];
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
                    Text(
                      l10n?.emptyQueue ?? 'No surveys in local offline queue',
                      style: const TextStyle(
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
            separatorBuilder: (_, index) =>
                const SizedBox(height: AppSpacing.xs),
            itemBuilder: (context, index) {
              final s = surveys[index];
              final (stateColor, stateBg, stateIcon) = _getStateAttributes(
                s.state,
              );

              return Container(
                decoration: BoxDecoration(
                  color: AppColors.surfaceCard,
                  borderRadius: BorderRadius.circular(AppRadii.card),
                  border: Border.all(
                    color: AppColors.borderHairline,
                    width: 1.0,
                  ),
                  boxShadow: AppShadows.card,
                ),
                padding: const EdgeInsets.symmetric(
                  horizontal: 14,
                  vertical: 12,
                ),
                child: Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: stateBg,
                        borderRadius: BorderRadius.circular(AppRadii.sm),
                      ),
                      child: Icon(stateIcon, color: stateColor, size: 20),
                    ),
                    const SizedBox(width: AppSpacing.md),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '${l10n?.surveyLabel ?? 'Survey'}: ${s.surveyId.length > 8 ? s.surveyId.substring(0, 8) : s.surveyId}...',
                            style: const TextStyle(
                              fontWeight: FontWeight.bold,
                              fontSize: 14,
                              color: AppColors.textPrimary,
                            ),
                          ),
                          const SizedBox(height: 3),
                          Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 6,
                                  vertical: 2,
                                ),
                                decoration: BoxDecoration(
                                  color: stateBg,
                                  borderRadius: BorderRadius.circular(
                                    AppRadii.xs,
                                  ),
                                ),
                                child: Text(
                                  s.state.name.toUpperCase(),
                                  style: TextStyle(
                                    fontSize: 10,
                                    fontWeight: FontWeight.bold,
                                    color: stateColor,
                                  ),
                                ),
                              ),
                              const SizedBox(width: 8),
                              Text(
                                'Lang: ${s.consentLanguage}',
                                style: const TextStyle(
                                  fontSize: 12,
                                  color: AppColors.textSecondary,
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 8),
                    Text(
                      '${s.fileSizeBytes ~/ 1024} KB',
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: AppColors.textSecondary,
                        fontFeatures: [FontFeature.tabularFigures()],
                      ),
                    ),
                  ],
                ),
              );
            },
          );
        },
      ),
    );
  }

  (Color, Color, IconData) _getStateAttributes(QueueState state) {
    switch (state) {
      case QueueState.queued:
        return (
          AppColors.statusWarning,
          AppColors.statusWarningSoft,
          Icons.schedule,
        );
      case QueueState.uploading:
        return (
          AppColors.statusInfo,
          AppColors.statusInfoSoft,
          Icons.cloud_upload_outlined,
        );
      case QueueState.uploaded:
      case QueueState.processed:
        return (
          AppColors.statusOnline,
          AppColors.statusOnlineSoft,
          Icons.check_circle_outline,
        );
      case QueueState.failedRetryable:
        return (
          AppColors.statusWarning,
          AppColors.statusWarningSoft,
          Icons.replay,
        );
      case QueueState.failedNeedsAttention:
        return (
          AppColors.statusError,
          AppColors.statusErrorSoft,
          Icons.error_outline,
        );
      case QueueState.withdrawn:
        return (AppColors.textSecondary, AppColors.surfaceSubtle, Icons.block);
      default:
        return (
          AppColors.textSecondary,
          AppColors.surfaceSubtle,
          Icons.info_outline,
        );
    }
  }
}
