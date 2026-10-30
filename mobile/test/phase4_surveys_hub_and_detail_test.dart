import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:field_survey_app/core/database/database_provider.dart';
import 'package:field_survey_app/features/surveys/presentation/surveys_hub_screen.dart';
import 'package:field_survey_app/features/surveys/presentation/survey_detail_screen.dart';
import 'package:field_survey_app/features/settings/presentation/settings_screen.dart';
import 'package:field_survey_app/features/queue/queue_models.dart';
import 'package:field_survey_app/features/auth/domain/auth_models.dart';
import 'package:field_survey_app/features/auth/presentation/auth_notifier.dart';

class MockSurveyorAuthNotifier extends AuthNotifier {
  @override
  AuthState build() => const AuthState(
    user: AuthUser(
      id: 'usr-surv-01',
      name: 'Priya Sharma',
      email: 'priya.sharma@fieldsurvey.internal',
      role: UserRole.surveyor,
      tenantId: 'tenant-alpha',
      campaignId: 'camp-pune-2026',
    ),
  );
}

class MockSupervisorAuthNotifier extends AuthNotifier {
  @override
  AuthState build() => const AuthState(
    user: AuthUser(
      id: 'usr-sup-01',
      name: 'Anita Deshmukh',
      email: 'anita.sup@fieldsurvey.internal',
      role: UserRole.supervisor,
      tenantId: 'tenant-alpha',
      campaignId: 'camp-pune-2026',
    ),
  );
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('Phase 4: Surveys Hub, Detail View & Evidence Isolation Tests', () {
    testWidgets(
      'TSK-4.1: SurveysHubScreen renders segmented control and pending queue items',
      (tester) async {
        FlutterSecureStorage.setMockInitialValues({});
        final container = ProviderContainer();
        addTearDown(container.dispose);

        final db = container.read(databaseProvider);
        await db.insertOrUpdate(
          SurveyQueueItem(
            surveyId: 'survey-hub-test-01',
            campaignId: 'camp-pune',
            tenantId: 'tenant-alpha',
            surveyorId: 'usr-surv-01',
            state: QueueState.queued,
            localAudioPath: '/sandbox/audio/test1.wav',
            audioSha256: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
            fileSizeBytes: 1024 * 500,
            consentId: 'consent-01',
            consentLanguage: 'mr',
            consentNoticeVersion: 'v1.0',
            consentMethod: 'affirmative_tap',
            consentGrantedAt: DateTime.now().toUtc(),
            gpsSamplesJson: '[]',
            retryCount: 0,
            createdAt: DateTime.now().toUtc(),
            updatedAt: DateTime.now().toUtc(),
          ),
        );

        await tester.pumpWidget(
          UncontrolledProviderScope(
            container: container,
            child: const MaterialApp(
              home: SurveysHubScreen(),
            ),
          ),
        );
        await tester.pumpAndSettle();

        expect(find.text('Surveys Hub'), findsOneWidget);
        expect(find.textContaining('Offline Queue (1)'), findsOneWidget);
        expect(find.textContaining('Completed History (0)'), findsOneWidget);
        expect(find.textContaining('survey-h...'), findsOneWidget);
        expect(find.textContaining('500 KB • MR'), findsOneWidget);
        expect(find.text('Sync All Now (1 Pending)'), findsOneWidget);
      },
    );

    testWidgets(
      'TSK-4.2 & TSK-4.3: SurveyDetailScreen strictly isolates AI classification from surveyor',
      (tester) async {
        FlutterSecureStorage.setMockInitialValues({});
        final container = ProviderContainer(
          overrides: [
            authProvider.overrideWith(() => MockSurveyorAuthNotifier()),
          ],
        );
        addTearDown(container.dispose);

        final db = container.read(databaseProvider);
        const testId = 'survey-detail-surveyor-01';
        await db.insertOrUpdate(
          SurveyQueueItem(
            surveyId: testId,
            campaignId: 'camp-pune',
            tenantId: 'tenant-alpha',
            surveyorId: 'usr-surv-01',
            state: QueueState.queued,
            localAudioPath: '/sandbox/audio/$testId.wav',
            audioSha256: '785b0751fc2c53dc14a4ce3d800e69ef9ce1009eb327ccf458afe09c242c26c9',
            fileSizeBytes: 1024 * 1024,
            consentId: 'consent-surveyor-01',
            consentLanguage: 'en',
            consentNoticeVersion: 'v1.0',
            consentMethod: 'affirmative_tap',
            consentGrantedAt: DateTime.now().toUtc(),
            gpsSamplesJson: '[]',
            retryCount: 0,
            createdAt: DateTime.now().toUtc(),
            updatedAt: DateTime.now().toUtc(),
          ),
        );

        await tester.pumpWidget(
          UncontrolledProviderScope(
            container: container,
            child: const MaterialApp(
              home: SurveyDetailScreen(surveyId: testId),
            ),
          ),
        );
        await tester.pumpAndSettle();

        expect(find.text('Survey Detail'), findsOneWidget);
        expect(find.textContaining('Survey ID: $testId'), findsOneWidget);
        expect(find.text('QUEUED'), findsOneWidget);
        expect(find.text('DPDP Consent & Legal Proof'), findsOneWidget);
        expect(find.text('Evidence Integrity'), findsOneWidget);

        // Surveyor CANNOT see AI topic classification or model scores (Rule 5 & GAP-04)
        expect(find.textContaining('Supervisor Oversight: AI Classification'), findsNothing);
        expect(find.textContaining('Model Confidence'), findsNothing);
        expect(find.textContaining('Play Verified Audio Clip'), findsNothing);

        // Explanatory isolation banner is shown
        expect(
          find.textContaining('AI classification metrics and quality scores are strictly isolated'),
          findsOneWidget,
        );
      },
    );

    testWidgets(
      'TSK-4.3: SurveyDetailScreen renders AI classification & audio player for supervisor',
      (tester) async {
        FlutterSecureStorage.setMockInitialValues({});
        final container = ProviderContainer(
          overrides: [
            authProvider.overrideWith(() => MockSupervisorAuthNotifier()),
          ],
        );
        addTearDown(container.dispose);

        final db = container.read(databaseProvider);
        const testId = 'survey-detail-sup-01';
        await db.insertOrUpdate(
          SurveyQueueItem(
            surveyId: testId,
            campaignId: 'camp-pune',
            tenantId: 'tenant-alpha',
            surveyorId: 'usr-surv-01',
            state: QueueState.uploaded,
            localAudioPath: '/sandbox/audio/$testId.wav',
            audioSha256: '785b0751fc2c53dc14a4ce3d800e69ef9ce1009eb327ccf458afe09c242c26c9',
            fileSizeBytes: 1024 * 1024,
            consentId: 'consent-sup-01',
            consentLanguage: 'en',
            consentNoticeVersion: 'v1.0',
            consentMethod: 'affirmative_tap',
            consentGrantedAt: DateTime.now().toUtc(),
            gpsSamplesJson: '[]',
            retryCount: 0,
            createdAt: DateTime.now().toUtc(),
            updatedAt: DateTime.now().toUtc(),
          ),
        );

        await tester.pumpWidget(
          UncontrolledProviderScope(
            container: container,
            child: const MaterialApp(
              home: SurveyDetailScreen(surveyId: testId),
            ),
          ),
        );
        await tester.pumpAndSettle();

        // Supervisor sees AI classification and audio clip player
        expect(
          find.text('Supervisor Oversight: AI Classification'),
          findsOneWidget,
        );
        expect(find.textContaining('Model Confidence: 94.2%'), findsOneWidget);
        expect(find.text('Play Verified Audio Clip'), findsOneWidget);
      },
    );

    testWidgets(
      'TSK-4.4: Sign Out in SettingsScreen with unsynced surveys shows warning modal',
      (tester) async {
        FlutterSecureStorage.setMockInitialValues({});
        final container = ProviderContainer(
          overrides: [
            authProvider.overrideWith(() => MockSurveyorAuthNotifier()),
          ],
        );
        addTearDown(container.dispose);

        // Add pending upload to SQLite DB
        final db = container.read(databaseProvider);
        await db.insertOrUpdate(
          SurveyQueueItem(
            surveyId: 'survey-pending-unsynced',
            campaignId: 'camp-pune',
            tenantId: 'tenant-alpha',
            surveyorId: 'usr-surv-01',
            state: QueueState.queued, // Pending
            localAudioPath: '/sandbox/audio/pending.wav',
            audioSha256: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
            fileSizeBytes: 1024,
            consentId: 'consent-pending',
            consentLanguage: 'en',
            consentNoticeVersion: 'v1.0',
            consentMethod: 'affirmative_tap',
            consentGrantedAt: DateTime.now().toUtc(),
            gpsSamplesJson: '[]',
            retryCount: 0,
            createdAt: DateTime.now().toUtc(),
            updatedAt: DateTime.now().toUtc(),
          ),
        );

        await tester.pumpWidget(
          UncontrolledProviderScope(
            container: container,
            child: const MaterialApp(
              home: SettingsScreen(),
            ),
          ),
        );
        await tester.pumpAndSettle();

        // Scroll down to Sign Out button
        await tester.scrollUntilVisible(find.text('Sign Out'), 100);
        await tester.tap(find.text('Sign Out'));
        await tester.pumpAndSettle();

        // Intercepted with unsynced survey warning modal
        expect(find.text('Unsynced Surveys Pending'), findsOneWidget);
        expect(
          find.textContaining('You have 1 survey(s) stored locally'),
          findsOneWidget,
        );
        expect(find.text('Cancel & Stay'), findsOneWidget);
        expect(find.text('Sign Out Anyway'), findsOneWidget);
      },
    );
  });
}
