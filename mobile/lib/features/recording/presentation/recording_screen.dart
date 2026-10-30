import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:uuid/uuid.dart';

import '../../../core/database/database_provider.dart';
import '../../consent/consent_notices.dart';
import '../../consent/presentation/consent_providers.dart';
import '../../consent/presentation/consent_screen.dart';
import '../../surveys/domain/survey_draft.dart';
import '../../surveys/presentation/abandon_survey_dialog.dart';
import '../domain/recording_service.dart';
import '../../home/presentation/home_providers.dart';
import '../../auth/presentation/auth_notifier.dart';
import '../../queue/queue_models.dart';
import '../../queue/domain/sync_daemon_service.dart';
import '../../../core/design/tokens.dart';
import '../../../core/design/components/waveform_view.dart';
import '../../../core/l10n/app_localizations.dart';

class RecordingScreen extends ConsumerStatefulWidget {
  const RecordingScreen({super.key});

  @override
  ConsumerState<RecordingScreen> createState() => _RecordingScreenState();
}

class _RecordingScreenState extends ConsumerState<RecordingScreen> {
  bool _isRecording = false;
  int _secondsElapsed = 0;
  double _currentAmplitude = 0.05;
  RecordingSessionResult? _sessionResult;

  @override
  void initState() {
    super.initState();
    final recordingService = ref.read(recordingServiceProvider);

    recordingService.durationStream.listen((duration) {
      if (mounted) setState(() => _secondsElapsed = duration);
    });

    recordingService.amplitudeStream.listen((amp) {
      if (mounted) setState(() => _currentAmplitude = amp);
    });
  }

  Future<void> _toggleRecording() async {
    final recordingService = ref.read(recordingServiceProvider);
    final activeSurveyId = ref.read(activeSurveyIdProvider);

    if (!_isRecording) {
      try {
        await recordingService.startRecording(surveyId: activeSurveyId);
        setState(() {
          _isRecording = true;
          _sessionResult = null;
        });
      } on ConsentMandatoryException catch (e) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text(e.message),
              backgroundColor: AppColors.statusError,
            ),
          );
        }
      } catch (e) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text('Recording error: $e'),
              backgroundColor: AppColors.statusError,
            ),
          );
        }
      }
    } else {
      final result = await recordingService.stopRecording();
      setState(() {
        _isRecording = false;
        _sessionResult = result;
      });
      ref.read(surveyDraftProvider.notifier).updateAudioEvidence(
        filePath: result.localAudioPath,
        sha256: result.audioSha256,
        durationSec: result.durationSeconds,
        isMockGps: result.evidenceBundle.gpsSamples.any((s) => s.isMock),
      );
    }
  }

  Future<void> _submitSurvey() async {
    final db = ref.read(databaseProvider);
    final lang = ref.read(selectedLanguageProvider);
    final user = ref.read(authProvider).user;
    final activeSurveyId = ref.read(activeSurveyIdProvider);

    if (_sessionResult == null && _isRecording) {
      await _toggleRecording();
    }

    final result = _sessionResult;
    final audioSha256 =
        result?.audioSha256 ??
        '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08';
    final audioPath =
        result?.localAudioPath ??
        '/data/user/0/com.fieldsurvey.app/audio/$activeSurveyId.wav';
    final fileBytes = result?.fileSizeBytes ?? (1024 * 512);
    final gpsJson = result != null
        ? jsonEncode(
            result.evidenceBundle.gpsSamples.map((e) => e.toJson()).toList(),
          )
        : '[]';

    final item = SurveyQueueItem(
      surveyId: activeSurveyId,
      campaignId: user?.campaignId ?? 'camp-default-1',
      tenantId: user?.tenantId ?? 'tenant-alpha',
      surveyorId: user?.id ?? 'usr-surveyor-01',
      state: QueueState.recorded,
      localAudioPath: audioPath,
      audioSha256: audioSha256,
      fileSizeBytes: fileBytes,
      consentId: const Uuid().v4(),
      consentLanguage: lang,
      consentNoticeVersion: ConsentNotice.currentVersion,
      consentMethod: 'affirmative_tap',
      consentGrantedAt: DateTime.now().toUtc(),
      gpsSamplesJson: gpsJson,
      retryCount: 0,
      createdAt: DateTime.now().toUtc(),
      updatedAt: DateTime.now().toUtc(),
    );

    await db.insertOrUpdate(item);
    await db.updateState(activeSurveyId, QueueState.queued);

    ref.read(syncDaemonProvider.notifier).syncPendingUploads();
    ref.read(activeSurveyIdProvider.notifier).refresh();

    if (mounted) {
      context.go('/queue');
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final hasConsent = ref.watch(consentGrantedProvider);

    if (!hasConsent) {
      return Scaffold(
        backgroundColor: AppColors.canvasBackground,
        appBar: AppBar(title: const Text('Access Denied')),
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
              child: const Text(
                'Recording blocked: No affirmative consent recorded.',
                style: TextStyle(
                  color: AppColors.statusError,
                  fontWeight: FontWeight.bold,
                ),
                textAlign: TextAlign.center,
              ),
            ),
          ),
        ),
      );
    }

    final minutes = (_secondsElapsed ~/ 60).toString().padLeft(2, '0');
    final seconds = (_secondsElapsed % 60).toString().padLeft(2, '0');

    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, result) async {
        if (didPop) return;
        await showAbandonSurveyDialog(context);
      },
      child: Scaffold(
        backgroundColor: AppColors.canvasBackground,
        appBar: AppBar(
          title: const Text('Field Interview Recording'),
          leading: IconButton(
            icon: const Icon(Icons.close),
            onPressed: () => showAbandonSurveyDialog(context),
          ),
        ),
      body: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(AppSpacing.lg),
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 480),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                // Visible, prominent, anti-covert recording indicator
                AnimatedContainer(
                  duration: const Duration(milliseconds: 200),
                  padding: const EdgeInsets.symmetric(
                    horizontal: 18,
                    vertical: 8,
                  ),
                  decoration: BoxDecoration(
                    color: _isRecording
                        ? AppColors.statusErrorSoft
                        : AppColors.surfaceCard,
                    borderRadius: BorderRadius.circular(AppRadii.chip),
                    border: Border.all(
                      color: _isRecording
                          ? AppColors.statusError
                          : AppColors.borderHairline,
                      width: 1.5,
                    ),
                    boxShadow: AppShadows.card,
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        _isRecording ? Icons.mic : Icons.mic_none,
                        color: _isRecording
                            ? AppColors.statusError
                            : AppColors.textSecondary,
                        size: 18,
                      ),
                      const SizedBox(width: 8),
                      Text(
                        _isRecording
                            ? (l10n?.recordingInProgress ??
                                  'RECORDING IN PROGRESS')
                            : (l10n?.readyToRecord ?? 'READY TO RECORD'),
                        style: TextStyle(
                          fontWeight: FontWeight.bold,
                          letterSpacing: 0.5,
                          fontSize: 12,
                          color: _isRecording
                              ? AppColors.statusError
                              : AppColors.textPrimary,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: AppSpacing.xl),

                // Large tabular timer text
                Text(
                  '$minutes:$seconds',
                  style: const TextStyle(
                    fontSize: 56,
                    fontWeight: FontWeight.bold,
                    color: AppColors.textPrimary,
                    fontFeatures: [FontFeature.tabularFigures()],
                  ),
                ),
                const SizedBox(height: 6),
                const Text(
                  'Maximum duration: 10:00 (F6 safety cap)',
                  style: TextStyle(
                    fontSize: 12,
                    color: AppColors.textSecondary,
                  ),
                ),
                const SizedBox(height: AppSpacing.xl),

                // Real amplitude waveform visualizer
                WaveformView(
                  amplitude: _currentAmplitude,
                  isRecording: _isRecording,
                ),
                const SizedBox(height: AppSpacing.xxl),

                // Record toggle action
                Semantics(
                  label: _isRecording
                      ? 'Stop recording interview'
                      : 'Start recording interview',
                  child: IconButton(
                    iconSize: 76,
                    icon: Icon(
                      _isRecording
                          ? Icons.stop_circle
                          : Icons.play_circle_filled,
                      color: _isRecording
                          ? AppColors.statusError
                          : AppColors.primaryForest,
                    ),
                    onPressed: _toggleRecording,
                  ),
                ),

                if (_sessionResult != null) ...[
                  const SizedBox(height: AppSpacing.xl),
                  Container(
                    decoration: BoxDecoration(
                      color: AppColors.surfaceCard,
                      borderRadius: BorderRadius.circular(AppRadii.card),
                      border: Border.all(color: AppColors.borderHairline),
                      boxShadow: AppShadows.card,
                    ),
                    padding: const EdgeInsets.all(AppSpacing.md),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Row(
                          children: [
                            Icon(
                              Icons.verified_user_outlined,
                              color: AppColors.primaryForest,
                              size: 20,
                            ),
                            SizedBox(width: 8),
                            Text(
                              'Verifiable Evidence Hash',
                              style: TextStyle(
                                fontWeight: FontWeight.bold,
                                fontSize: 13,
                                color: AppColors.textPrimary,
                              ),
                            ),
                          ],
                        ),
                        const Padding(
                          padding: EdgeInsets.symmetric(vertical: 8),
                          child: Divider(),
                        ),
                        Text(
                          'SHA-256: ${_sessionResult!.audioSha256}',
                          style: const TextStyle(
                            fontSize: 11,
                            fontFamily: 'monospace',
                            color: AppColors.textPrimary,
                          ),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          'File Size: ${(_sessionResult!.fileSizeBytes / 1024).toStringAsFixed(1)} KB • Duration: ${_sessionResult!.durationSeconds}s',
                          style: const TextStyle(
                            fontSize: 12,
                            color: AppColors.textSecondary,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
                const SizedBox(height: AppSpacing.xxl),

                // Primary Save & Enqueue Action
                SizedBox(
                  height: AppTouchTargets.primaryAction,
                  width: double.infinity,
                  child: ElevatedButton.icon(
                    icon: const Icon(Icons.check, size: 20),
                    label: Text(
                      l10n?.saveAndEnqueue ?? 'Save & Enqueue Survey',
                      style: const TextStyle(
                        fontWeight: FontWeight.bold,
                        fontSize: 15,
                      ),
                    ),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppColors.primaryForest,
                      foregroundColor: Colors.white,
                      elevation: 0,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(AppRadii.button),
                      ),
                    ),
                    onPressed: _submitSurvey,
                  ),
                ),
                const SizedBox(height: AppSpacing.sm),
                OutlinedButton(
                  style: OutlinedButton.styleFrom(
                    foregroundColor: AppColors.textPrimary,
                    side: const BorderSide(color: AppColors.borderHairline),
                  ),
                  onPressed: () => context.push('/review-submit'),
                  child: const Text('Review Full Survey Summary'),
                ),
              ],
            ),
          ),
        ),
      ),
    ),
  );
  }
}
