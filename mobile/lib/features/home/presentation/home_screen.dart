import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'home_providers.dart';
import '../../auth/presentation/auth_notifier.dart';
import '../../queue/domain/sync_daemon_service.dart';
import '../../../core/design/tokens.dart';
import '../../../core/design/components/ambient_header.dart';
import '../../../core/design/components/connectivity_badge.dart';
import '../../../core/design/components/language_pill_selector.dart';
import '../../../core/design/components/progress_ring.dart';
import '../../../core/design/components/stat_card.dart';
import '../../../core/l10n/app_localizations.dart';

class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final lang = ref.watch(selectedLanguageProvider);
    final authState = ref.watch(authProvider);
    final user = authState.user;
    final syncStatus = ref.watch(syncDaemonProvider);
    final l10n = AppLocalizations.of(context);
    final isSupervisor = user?.isSupervisorOrAdmin ?? false;

    return Scaffold(
      backgroundColor: AppColors.canvasBackground,
      appBar: AppBar(
        title: Text(l10n?.appTitle ?? 'Field Survey Engine'),
        actions: const [
          Padding(
            padding: EdgeInsets.only(right: 16.0),
            child: ConnectivityBadge(isOnline: true),
          ),
        ],
      ),
      body: SingleChildScrollView(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Ambient Drifting Header / Profile summary
            AmbientHeader(
              child: Padding(
                padding: const EdgeInsets.symmetric(
                  horizontal: 16.0,
                  vertical: 14.0,
                ),
                child: Row(
                  children: [
                    CircleAvatar(
                      radius: 20,
                      backgroundColor: AppColors.primaryForest,
                      child: Text(
                        user?.name.isNotEmpty == true
                            ? user!.name[0].toUpperCase()
                            : 'S',
                        style: const TextStyle(
                          color: Colors.white,
                          fontWeight: FontWeight.bold,
                          fontSize: 15,
                        ),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            user?.name ?? 'Field Surveyor',
                            style: const TextStyle(
                              fontWeight: FontWeight.bold,
                              fontSize: 15,
                              color: AppColors.textPrimary,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            '${user?.tenantId.toUpperCase() ?? "TENANT"} • Ward 42 South • ${user?.role.name.toUpperCase() ?? "SURVEYOR"}',
                            style: const TextStyle(
                              fontSize: 12,
                              color: AppColors.textSecondary,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(AppSpacing.md),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // Language Selector (Anti-wrap compact pills)
                  Text(
                    l10n?.selectLanguage ??
                        'Survey Language / भाषा / भाषा निवडा:',
                    style: const TextStyle(
                      fontWeight: FontWeight.w600,
                      fontSize: 13,
                      color: AppColors.textSecondary,
                    ),
                  ),
                  const SizedBox(height: 8),
                  LanguagePillSelector(
                    selectedLanguage: lang,
                    onLanguageSelected: (newLang) {
                      ref
                          .read(selectedLanguageProvider.notifier)
                          .setLanguage(newLang);
                    },
                  ),
                  const SizedBox(height: AppSpacing.md),

                  // Daily Quota Progress Gauge
                  const ProgressRing(completed: 18, target: 25),
                  const SizedBox(height: AppSpacing.md),

                  // Dominant Primary Action
                  SizedBox(
                    height: AppTouchTargets.primaryAction,
                    child: ElevatedButton.icon(
                      icon: const Icon(Icons.assignment_add, size: 20),
                      label: Text(
                        l10n?.startHouseholdSurvey ??
                            'Start New Household Survey',
                        style: const TextStyle(
                          fontSize: 15,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppColors.primaryForest,
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(AppRadii.button),
                        ),
                        elevation: 0,
                      ),
                      onPressed: () => context.push('/assignment'),
                    ),
                  ),
                  const SizedBox(height: 10),

                  // Outlined button for Offline Queue Status
                  SizedBox(
                    height: AppTouchTargets.minTarget,
                    child: OutlinedButton.icon(
                      icon: const Icon(
                        Icons.cloud_sync_outlined,
                        size: 20,
                        color: AppColors.textPrimary,
                      ),
                      label: Text(
                        l10n?.viewOfflineQueue ?? 'View Offline Queue Status',
                        style: const TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                          color: AppColors.textPrimary,
                        ),
                      ),
                      style: OutlinedButton.styleFrom(
                        backgroundColor: AppColors.surfaceCard,
                        side: const BorderSide(
                          color: AppColors.borderHairline,
                          width: 1.5,
                        ),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(AppRadii.button),
                        ),
                      ),
                      onPressed: () => context.push('/queue'),
                    ),
                  ),
                  const SizedBox(height: AppSpacing.md),

                  // Quick Metrics Grid
                  Row(
                    children: [
                      Expanded(
                        child: StatCard(
                          icon: Icons.cloud_queue,
                          label: 'Queue Status',
                          value: '${syncStatus.pendingCount} Pending',
                          color: syncStatus.pendingCount > 0
                              ? AppColors.statusWarning
                              : AppColors.statusOnline,
                          onTap: () => context.push('/queue'),
                        ),
                      ),
                      const SizedBox(width: AppSpacing.md),
                      Expanded(
                        child: StatCard(
                          icon: Icons.graphic_eq,
                          label: 'Evidence Clips',
                          value: '18 Ready',
                          color: AppColors.primaryForest,
                          onTap: () => context.push('/evidence'),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: AppSpacing.md),

                  // Background Sync Card with 1-Tap Trigger
                  Container(
                    decoration: BoxDecoration(
                      color: AppColors.surfaceCard,
                      borderRadius: BorderRadius.circular(AppRadii.card),
                      border: Border.all(color: AppColors.borderHairline),
                      boxShadow: AppShadows.card,
                    ),
                    padding: const EdgeInsets.all(AppSpacing.md),
                    child: Row(
                      children: [
                        CircleAvatar(
                          radius: 20,
                          backgroundColor: syncStatus.isSyncing
                              ? AppColors.statusInfoSoft
                              : AppColors.statusOnlineSoft,
                          child: Icon(
                            syncStatus.isSyncing
                                ? Icons.sync
                                : Icons.cloud_done_outlined,
                            size: 20,
                            color: syncStatus.isSyncing
                                ? AppColors.statusInfo
                                : AppColors.statusOnline,
                          ),
                        ),
                        const SizedBox(width: AppSpacing.md),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text(
                                'Background Evidence Sync',
                                style: TextStyle(
                                  fontWeight: FontWeight.bold,
                                  fontSize: 14,
                                  color: AppColors.textPrimary,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                syncStatus.isSyncing
                                    ? 'Uploading audio & verifying SHA-256...'
                                    : 'All local surveys matched & synced',
                                style: const TextStyle(
                                  fontSize: 12,
                                  color: AppColors.textSecondary,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 8),
                        ElevatedButton(
                          style: ElevatedButton.styleFrom(
                            visualDensity: VisualDensity.compact,
                            padding: const EdgeInsets.symmetric(
                              horizontal: 14,
                              vertical: 8,
                            ),
                            backgroundColor: AppColors.primaryForest,
                            foregroundColor: Colors.white,
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(
                                AppRadii.button,
                              ),
                            ),
                          ),
                          onPressed: syncStatus.isSyncing
                              ? null
                              : () => ref
                                    .read(syncDaemonProvider.notifier)
                                    .syncPendingUploads(),
                          child: syncStatus.isSyncing
                              ? const SizedBox(
                                  height: 14,
                                  width: 14,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2,
                                    color: Colors.white,
                                  ),
                                )
                              : const Text(
                                  'Sync Now',
                                  style: TextStyle(fontSize: 12),
                                ),
                        ),
                      ],
                    ),
                  ),

                  if (isSupervisor) ...[
                    const SizedBox(height: AppSpacing.md),
                    Container(
                      decoration: BoxDecoration(
                        color: AppColors.surfaceCard,
                        borderRadius: BorderRadius.circular(AppRadii.card),
                        border: Border.all(
                          color: AppColors.accentGold.withAlpha(120),
                        ),
                        boxShadow: AppShadows.card,
                      ),
                      child: Material(
                        color: Colors.transparent,
                        child: ListTile(
                          leading: const CircleAvatar(
                            radius: 18,
                            backgroundColor: AppColors.accentGoldSoft,
                            child: Icon(
                              Icons.fact_check_outlined,
                              size: 20,
                              color: AppColors.primaryForest,
                            ),
                          ),
                          title: const Text(
                            'Supervisor QA Queue',
                            style: TextStyle(
                              fontWeight: FontWeight.bold,
                              fontSize: 14,
                              color: AppColors.textPrimary,
                            ),
                          ),
                          subtitle: const Text(
                            '1 item flagged for low confidence / audit review',
                            style: TextStyle(
                              fontSize: 12,
                              color: AppColors.textSecondary,
                            ),
                          ),
                          trailing: const Icon(
                            Icons.arrow_forward_ios,
                            size: 14,
                            color: AppColors.textSecondary,
                          ),
                          onTap: () => context.push('/review'),
                        ),
                      ),
                    ),
                  ],
                  const SizedBox(height: AppSpacing.xl),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
