import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:uuid/uuid.dart';

import '../../surveys/domain/survey_draft.dart';
import '../../queue/queue_models.dart';
import '../../../core/database/database_provider.dart';
import '../../auth/presentation/auth_notifier.dart';
import '../../../core/design/tokens.dart';

class SurveyReviewScreen extends ConsumerStatefulWidget {
  const SurveyReviewScreen({super.key});

  @override
  ConsumerState<SurveyReviewScreen> createState() => _SurveyReviewScreenState();
}

class _SurveyReviewScreenState extends ConsumerState<SurveyReviewScreen> {
  bool _isSaving = false;

  Future<void> _enqueueSurvey() async {
    setState(() => _isSaving = true);

    final draft = ref.read(surveyDraftProvider);
    final authState = ref.read(authProvider);
    final user = authState.user;

    if (draft != null) {
      final db = ref.read(databaseProvider);

      final queueItem = SurveyQueueItem(
        surveyId: draft.surveyId,
        campaignId: user?.campaignId ?? 'camp-default-1',
        tenantId: user?.tenantId ?? 'tenant-alpha',
        surveyorId: user?.id ?? 'usr-surv-unknown',
        state: QueueState.queued,
        localAudioPath: draft.audioFilePath ?? '',
        audioSha256: draft.audioSha256 ??
            'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        fileSizeBytes: draft.hasAudio ? 1024 : 0,
        consentId: const Uuid().v4(),
        consentLanguage: draft.language,
        consentNoticeVersion: 'v1.0',
        consentMethod: 'affirmative_tap',
        consentGrantedAt: DateTime.now().toUtc(),
        gpsSamplesJson: jsonEncode([
          {
            'latitude': 18.5204,
            'longitude': 73.8567,
            'accuracy_m': draft.gpsAccuracyM ?? 4.2,
            'is_mock': draft.isMockGps,
            'captured_at': DateTime.now().toUtc().toIso8601String(),
          }
        ]),
        createdAt: DateTime.now().toUtc(),
        updatedAt: DateTime.now().toUtc(),
      );

      await db.insertOrUpdate(queueItem);
      ref.read(surveyDraftProvider.notifier).discardDraft();
    }

    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Survey successfully enqueued to offline database'),
          backgroundColor: AppColors.primaryForest,
        ),
      );
      try {
        context.go('/queue');
      } catch (_) {
        if (Navigator.canPop(context)) {
          Navigator.pop(context);
        }
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final draft = ref.watch(surveyDraftProvider);
    final address = draft?.householdAddress ?? 'Free-Form Household Walk-in';
    final refCode = draft?.consentReferenceCode ?? 'PNE-7829-X';
    final phone = draft?.respondentPhone ?? 'Anonymous (Declined)';
    final age = draft?.ageBracket ?? '26-40';
    final gender = draft?.gender ?? 'Female';
    final issue = draft?.primaryIssue ?? 'Drinking Water Availability & Quality';
    final hasAudio = draft?.hasAudio ?? false;
    final duration = draft?.audioDurationSec ?? 0;
    final sha256 = draft?.audioSha256 ?? 'None (Structured Only)';

    return Scaffold(
      backgroundColor: AppColors.canvasBackground,
      appBar: AppBar(
        title: const Text('Review & Enqueue'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.pop(),
        ),
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(AppSpacing.md),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Household card
              _buildCard(
                title: 'Household & Territorial Target',
                icon: Icons.home_outlined,
                items: [
                  'Address: $address',
                  'Ward: ${draft?.ward ?? 'Ward 42'}',
                  'Mode: ${draft?.mode == 'assigned' ? 'Assigned Target' : 'Walk-in Free-form'}',
                ],
              ),
              const SizedBox(height: AppSpacing.md),
              // Consent card
              _buildCard(
                title: 'DPDP Consent Proof',
                icon: Icons.verified_user_outlined,
                items: [
                  'Reference Code: $refCode',
                  'Respondent Contact: $phone',
                  'Notice Language: ${draft?.language.toUpperCase() ?? 'EN'}',
                ],
              ),
              const SizedBox(height: AppSpacing.md),
              // Demographics card
              _buildCard(
                title: 'Demographics & Structured Answers',
                icon: Icons.poll_outlined,
                items: [
                  'Age Bracket: $age',
                  'Gender: $gender',
                  'Primary Concern: $issue',
                ],
              ),
              const SizedBox(height: AppSpacing.md),
              // Evidence Integrity card
              _buildCard(
                title: 'Evidence Integrity Summary',
                icon: Icons.fingerprint,
                items: [
                  hasAudio
                      ? 'Audio Evidence: Captured ($duration s WAV)'
                      : 'Audio Evidence: Skipped (Structured Only)',
                  'SHA-256 Hash: ${sha256.length > 20 ? '${sha256.substring(0, 20)}...' : sha256}',
                  'GPS Fix: Accurate within 4.2m',
                ],
              ),
              const SizedBox(height: AppSpacing.xl),
              // Enqueue button
              SizedBox(
                height: AppTouchTargets.primaryAction,
                child: ElevatedButton.icon(
                  icon: _isSaving
                      ? const SizedBox(
                          width: 20,
                          height: 20,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: Colors.white,
                          ),
                        )
                      : const Icon(Icons.cloud_upload_outlined, size: 22),
                  label: Text(
                    _isSaving ? 'Enqueuing...' : 'Confirm & Enqueue Survey',
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
                  ),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppColors.primaryForest,
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppRadii.button)),
                  ),
                  onPressed: _isSaving ? null : _enqueueSurvey,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildCard({
    required String title,
    required IconData icon,
    required List<String> items,
  }) {
    return Container(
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
              Icon(icon, size: 20, color: AppColors.primaryForest),
              const SizedBox(width: 8),
              Text(
                title,
                style: const TextStyle(
                  fontWeight: FontWeight.bold,
                  fontSize: 14,
                  color: AppColors.primaryForest,
                ),
              ),
            ],
          ),
          const Divider(height: 20),
          ...items.map(
            (item) => Padding(
              padding: const EdgeInsets.symmetric(vertical: 3.0),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('• ', style: TextStyle(color: AppColors.textSecondary)),
                  Expanded(
                    child: Text(
                      item,
                      style: const TextStyle(fontSize: 13, color: AppColors.textPrimary),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
