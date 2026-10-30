import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../domain/sensor_service.dart';
import '../../consent/presentation/consent_providers.dart';
import '../../surveys/presentation/abandon_survey_dialog.dart';
import '../../../core/design/tokens.dart';
import '../../../core/l10n/app_localizations.dart';

final diagnosticsReportProvider = FutureProvider.autoDispose<SensorCheckReport>(
  (ref) async {
    final sensorService = ref.watch(sensorServiceProvider);
    return sensorService.runDiagnostics();
  },
);

class ChecklistScreen extends ConsumerWidget {
  const ChecklistScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final hasConsent = ref.watch(consentGrantedProvider);
    final reportAsync = ref.watch(diagnosticsReportProvider);
    final l10n = AppLocalizations.of(context);

    if (!hasConsent) {
      return Scaffold(
        backgroundColor: AppColors.canvasBackground,
        appBar: AppBar(title: Text(l10n?.consentError ?? 'Consent Error')),
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(AppSpacing.lg),
            child: Container(
              padding: const EdgeInsets.all(AppSpacing.md),
              decoration: BoxDecoration(
                color: AppColors.statusErrorSoft,
                borderRadius: BorderRadius.circular(AppRadii.card),
                border: Border.all(color: AppColors.statusError.withAlpha(100)),
              ),
              child: Text(
                l10n?.consentError ??
                    'Consent record mandatory before pre-recording checks.',
                style: const TextStyle(
                  color: AppColors.statusError,
                  fontWeight: FontWeight.bold,
                  fontSize: 14,
                ),
                textAlign: TextAlign.center,
              ),
            ),
          ),
        ),
      );
    }

    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, result) async {
        if (didPop) return;
        await showAbandonSurveyDialog(context);
      },
      child: Scaffold(
        backgroundColor: AppColors.canvasBackground,
        appBar: AppBar(
          title: Text(l10n?.preRecordingChecklist ?? 'Pre-Recording Checklist'),
          leading: IconButton(
            icon: const Icon(Icons.close),
            onPressed: () => showAbandonSurveyDialog(context),
          ),
          actions: [
          IconButton(
            icon: const Icon(Icons.refresh, color: AppColors.textPrimary),
            tooltip: 'Rerun diagnostics',
            onPressed: () => ref.refresh(diagnosticsReportProvider),
          ),
        ],
      ),
      body: reportAsync.when(
        loading: () => const Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              CircularProgressIndicator(color: AppColors.primaryForest),
              SizedBox(height: 16),
              Text(
                'Checking hardware sensors & permissions...',
                style: TextStyle(color: AppColors.textSecondary, fontSize: 14),
              ),
            ],
          ),
        ),
        error: (e, _) => Center(
          child: Padding(
            padding: const EdgeInsets.all(AppSpacing.lg),
            child: Text(
              'Diagnostics error: $e',
              style: const TextStyle(
                color: AppColors.statusError,
                fontWeight: FontWeight.bold,
              ),
            ),
          ),
        ),
        data: (report) {
          final isReady = report.isReadyToRecord;

          return Padding(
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
                  child: Column(
                    children: [
                      _buildSensorRow(
                        icon: Icons.mic_none,
                        title:
                            l10n?.microphonePermission ??
                            'Microphone Permission Available',
                        status: report.micStatus,
                      ),
                      const Divider(),
                      _buildSensorRow(
                        icon: Icons.location_on_outlined,
                        title:
                            l10n?.locationPermission ?? 'Location & GPS Active',
                        status: report.locationStatus,
                        subtitle: report.gpsAccuracyM != null
                            ? 'Accuracy: ${report.gpsAccuracyM!.toStringAsFixed(1)}m'
                            : null,
                      ),
                      const Divider(),
                      _buildSensorRow(
                        icon: Icons.battery_charging_full_outlined,
                        title:
                            l10n?.batterySufficient ??
                            'Battery Level Sufficient (>15%)',
                        status: report.batteryStatus,
                      ),
                      const Divider(),
                      _buildSensorRow(
                        icon: Icons.sd_card_outlined,
                        title:
                            l10n?.storageSufficient ??
                            'Storage Space Available (>100MB)',
                        status: report.storageStatus,
                      ),
                    ],
                  ),
                ),
                if (report.failureReason != null) ...[
                  const SizedBox(height: AppSpacing.md),
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: AppColors.statusWarningSoft,
                      borderRadius: BorderRadius.circular(AppRadii.sm),
                      border: Border.all(
                        color: AppColors.statusWarning.withAlpha(80),
                      ),
                    ),
                    child: Text(
                      report.failureReason!,
                      style: const TextStyle(
                        color: AppColors.statusWarning,
                        fontSize: 13,
                        fontWeight: FontWeight.w600,
                      ),
                      textAlign: TextAlign.center,
                    ),
                  ),
                ],
                const Spacer(),
                SizedBox(
                  height: AppTouchTargets.primaryAction,
                  child: ElevatedButton(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: isReady
                          ? AppColors.primaryForest
                          : AppColors.controlDisabled,
                      foregroundColor: isReady
                          ? Colors.white
                          : AppColors.textMuted,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(AppRadii.button),
                      ),
                      elevation: 0,
                    ),
                    onPressed: isReady ? () => context.push('/questions') : null,
                    child: const Text(
                      'Proceed to Survey Questions',
                      style: TextStyle(
                        fontWeight: FontWeight.bold,
                        fontSize: 15,
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: AppSpacing.sm),
              ],
            ),
          );
        },
      ),
    ),
  );
  }

  Widget _buildSensorRow({
    required IconData icon,
    required String title,
    required SensorCheckStatus status,
    String? subtitle,
  }) {
    Color color;
    IconData statusIcon;

    switch (status) {
      case SensorCheckStatus.ok:
        color = AppColors.statusOnline;
        statusIcon = Icons.check_circle_rounded;
        break;
      case SensorCheckStatus.warning:
        color = AppColors.statusWarning;
        statusIcon = Icons.warning_rounded;
        break;
      case SensorCheckStatus.blocked:
        color = AppColors.statusError;
        statusIcon = Icons.cancel_rounded;
        break;
      case SensorCheckStatus.checking:
        color = AppColors.textSecondary;
        statusIcon = Icons.sync;
        break;
    }

    return Padding(
      padding: const EdgeInsets.symmetric(
        horizontal: AppSpacing.md,
        vertical: 12.0,
      ),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              color: AppColors.primarySoft,
              borderRadius: BorderRadius.circular(AppRadii.sm),
            ),
            child: Icon(icon, color: AppColors.primaryForest, size: 20),
          ),
          const SizedBox(width: AppSpacing.md),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(
                    fontWeight: FontWeight.w600,
                    fontSize: 14,
                    color: AppColors.textPrimary,
                  ),
                ),
                if (subtitle != null) ...[
                  const SizedBox(height: 2),
                  Text(
                    subtitle,
                    style: const TextStyle(
                      fontSize: 12,
                      color: AppColors.textSecondary,
                    ),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(width: 8),
          Icon(statusIcon, color: color, size: 22),
        ],
      ),
    );
  }
}
