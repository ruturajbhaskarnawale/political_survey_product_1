import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:uuid/uuid.dart';

import '../consent_notices.dart';
import '../domain/consent_service.dart';
import 'consent_providers.dart';
import '../../surveys/presentation/abandon_survey_dialog.dart';
import '../../../core/design/tokens.dart';
import '../../../core/design/components/consent_choice_buttons.dart';
import '../../../core/design/components/language_pill_selector.dart';
import '../../../core/l10n/app_localizations.dart';

class ActiveSurveyIdNotifier extends Notifier<String> {
  @override
  String build() => const Uuid().v4();
  void refresh() => state = const Uuid().v4();
}

final activeSurveyIdProvider = NotifierProvider<ActiveSurveyIdNotifier, String>(
  () => ActiveSurveyIdNotifier(),
);

class ConsentScreen extends ConsumerWidget {
  const ConsentScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final respondentLang = ref.watch(respondentLanguageProvider);
    final notice = ConsentNotice.getNotice(respondentLang);
    final l10n = AppLocalizations.of(context);
    final activeSurveyId = ref.watch(activeSurveyIdProvider);

    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, result) async {
        if (didPop) return;
        await showAbandonSurveyDialog(context);
      },
      child: Scaffold(
        backgroundColor: AppColors.canvasBackground,
        appBar: AppBar(
          title: Text(notice.title),
          leading: IconButton(
            icon: const Icon(Icons.close),
            onPressed: () => showAbandonSurveyDialog(context),
          ),
        ),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(AppSpacing.md),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Language Tri-Split: Respondent Notice Language Selector
              Container(
                margin: const EdgeInsets.only(bottom: AppSpacing.sm),
                child: Row(
                  children: [
                    const Icon(Icons.translate, size: 18, color: AppColors.primaryForest),
                    const SizedBox(width: 8),
                    const Text(
                      'Respondent Language:',
                      style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: AppColors.textPrimary),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: LanguagePillSelector(
                        selectedLanguage: respondentLang,
                        onLanguageSelected: (newLang) {
                          ref.read(respondentLanguageProvider.notifier).setLanguage(newLang);
                        },
                      ),
                    ),
                  ],
                ),
              ),
              Expanded(
                child: SingleChildScrollView(
                  child: Container(
                    decoration: BoxDecoration(
                      color: AppColors.surfaceCard,
                      borderRadius: BorderRadius.circular(AppRadii.card),
                      border: Border.all(
                        color: AppColors.borderHairline,
                        width: 1.0,
                      ),
                      boxShadow: AppShadows.card,
                    ),
                    padding: const EdgeInsets.all(AppSpacing.lg),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Container(
                              padding: const EdgeInsets.all(8),
                              decoration: const BoxDecoration(
                                color: AppColors.primarySoft,
                                shape: BoxShape.circle,
                              ),
                              child: const Icon(
                                Icons.privacy_tip_outlined,
                                color: AppColors.primaryForest,
                                size: 22,
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Text(
                                notice.title,
                                style: const TextStyle(
                                  fontSize: 17,
                                  fontWeight: FontWeight.bold,
                                  color: AppColors.textPrimary,
                                ),
                              ),
                            ),
                          ],
                        ),
                        const Padding(
                          padding: EdgeInsets.symmetric(
                            vertical: AppSpacing.md,
                          ),
                          child: Divider(),
                        ),
                        _buildSection('Purpose / उद्देश', notice.purposeText),
                        const SizedBox(height: AppSpacing.md),
                        _buildSection(
                          'Data Collected / गोळा केलेली माहिती',
                          notice.dataCollectedText,
                        ),
                        const SizedBox(height: AppSpacing.md),
                        _buildSection(
                          'Storage & Retention / साठवण व कालावधी',
                          notice.retentionText,
                        ),
                        const SizedBox(height: AppSpacing.md),
                        _buildSection(
                          'Withdrawal Rights / संमती मागे घेण्याचा अधिकार',
                          notice.withdrawalText,
                        ),
                        const SizedBox(height: AppSpacing.md),
                        Container(
                          padding: const EdgeInsets.all(10),
                          decoration: BoxDecoration(
                            color: AppColors.surfaceSubtle,
                            borderRadius: BorderRadius.circular(AppRadii.xs),
                          ),
                          child: Text(
                            notice.dpoContactText,
                            style: const TextStyle(
                              fontSize: 12,
                              fontStyle: FontStyle.italic,
                              color: AppColors.textSecondary,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
              const SizedBox(height: AppSpacing.md),
              // Strictly neutral equal visual weight buttons per DPDP statutory consent principles
              ConsentChoiceButtons(
                agreeLabel: l10n?.affirmativeConsent ?? 'Agree and Record',
                declineLabel: l10n?.declineConsent ?? 'Do Not Record',
                onDecline: () {
                  ref.read(consentGrantedProvider.notifier).setConsent(false);
                  context.go('/');
                },
                onAgree: () {
                  ref
                      .read(consentServiceProvider)
                      .recordConsent(
                        ConsentRecord(
                          consentId: const Uuid().v4(),
                          surveyId: activeSurveyId,
                          noticeVersion: ConsentNotice.currentVersion,
                          language: respondentLang,
                          method: 'affirmative_tap',
                          grantedAt: DateTime.now().toUtc(),
                        ),
                      );

                  ref.read(consentGrantedProvider.notifier).setConsent(true);
                  context.push('/receipt');
                },
              ),
            ],
          ),
        ),
      ),
    ),
  );
  }

  Widget _buildSection(String heading, String body) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          heading,
          style: const TextStyle(
            fontWeight: FontWeight.bold,
            fontSize: 13,
            color: AppColors.primaryForest,
          ),
        ),
        const SizedBox(height: 4),
        Text(
          body,
          style: const TextStyle(
            fontSize: 14,
            height: 1.45,
            color: AppColors.textPrimary,
          ),
        ),
      ],
    );
  }
}
