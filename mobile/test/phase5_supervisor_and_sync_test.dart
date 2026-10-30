import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:field_survey_app/core/database/database_provider.dart';
import 'package:field_survey_app/core/database/survey_database.dart';
import 'package:field_survey_app/core/network/api_client.dart';
import 'package:field_survey_app/features/auth/presentation/auth_notifier.dart';
import 'package:field_survey_app/features/queue/queue_models.dart';
import 'package:field_survey_app/features/queue/domain/sync_daemon_service.dart';
import 'package:field_survey_app/features/review/presentation/supervisor_review_screen.dart';
import 'package:field_survey_app/features/review/domain/audit_event.dart';
import 'package:field_survey_app/features/evidence/domain/evidence_access_log.dart';
import 'package:field_survey_app/features/surveys/presentation/survey_detail_screen.dart';

class MockApiClient extends ApiClient {
  final List<Map<String, dynamic>> reviewQueueResponse;
  bool correctClassificationCalled = false;
  bool withdrawConsentCalled = false;
  bool syncAuditEventsCalled = false;
  bool syncAccessLogsCalled = false;

  MockApiClient({
    this.reviewQueueResponse = const [],
  });

  @override
  Future<List<Map<String, dynamic>>?> getReviewQueue() async {
    return reviewQueueResponse;
  }

  @override
  Future<bool> correctClassification({
    required String classificationId,
    required String fieldChanged,
    required dynamic newValue,
    dynamic oldValue,
    required String reason,
  }) async {
    correctClassificationCalled = true;
    return true;
  }

  @override
  Future<bool> withdrawConsent({
    required String surveyId,
    String? reason,
  }) async {
    withdrawConsentCalled = true;
    return true;
  }

  @override
  Future<bool> syncAuditEvents(List<Map<String, dynamic>> events) async {
    syncAuditEventsCalled = true;
    return true;
  }

  @override
  Future<bool> syncAccessLogs(List<Map<String, dynamic>> logs) async {
    syncAccessLogsCalled = true;
    return true;
  }
}

void main() {
  group('Phase 5: Supervisor Operations, Audio Playback & Sync Daemon Tests', () {
    late SqliteSurveyDatabase db;
    late MockApiClient mockApi;

    setUp(() {
      db = SqliteSurveyDatabase.inMemory();
      mockApi = MockApiClient(
        reviewQueueResponse: [
          {
            'classification_id': 'cls-phase5-001',
            'survey_id': 'srv-phase5-100',
            'relevance': 'relevant',
            'sentiment': 'negative',
            'topic': 'Electricity Load Shedding',
            'evidence_text': 'Frequent power cuts in morning',
            'start_ms': 1000,
            'end_ms': 4000,
            'confidence': 0.65,
            'review_status': 'needs_review',
            'surveyor_id': 'usr-surveyor-77',
          },
        ],
      );
    });

    tearDown(() {
      db.close();
    });

    testWidgets('TSK-5.2: SupervisorReviewScreen loads queue from ApiClient and sends correction', (tester) async {
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            databaseProvider.overrideWithValue(db),
            apiClientProvider.overrideWithValue(mockApi),
            authProvider.overrideWith(() => AuthNotifier()),
          ],
          child: const MaterialApp(
            home: SupervisorReviewScreen(items: []),
          ),
        ),
      );

      await tester.pump();
      await tester.pump(const Duration(milliseconds: 100));

      // Verify item loaded from mockApi
      expect(find.text('Supervisor Review Queue (1)'), findsOneWidget);
      expect(find.text('Frequent power cuts in morning'), findsOneWidget);
      expect(find.text('65%'), findsOneWidget);

      // Tap Review
      await tester.tap(find.text('Review'));
      await tester.pumpAndSettle();

      // Enter correction
      await tester.enterText(find.byType(TextField).at(0), 'Power Outages & Grid');
      await tester.enterText(find.byType(TextField).at(1), 'Standardized topic name');

      await tester.tap(find.text('Save Correction & Audit Log'));
      await tester.pumpAndSettle();

      // Verify backend API called
      expect(mockApi.correctClassificationCalled, isTrue);

      // Verify audit log recorded in SQLite
      final auditEvents = await db.getAuditEvents();
      expect(auditEvents.length, equals(1));
      expect(auditEvents.first.targetId, equals('cls-phase5-001'));
      expect(auditEvents.first.newValue, equals('Power Outages & Grid'));
      expect(auditEvents.first.reason, equals('Standardized topic name'));
    });

    testWidgets('TSK-5.3: Verified Consent Withdrawal shreds local audio file and revokes consent on backend', (tester) async {
      // Create temporary audio file on disk to verify physical shredding
      final tempDir = Directory.systemTemp.createTempSync('survey_audio_test');
      final tempAudioFile = File('${tempDir.path}/test_survey_shred.wav');
      tempAudioFile.writeAsStringSync('RIFF....fake_wav_audio_payload');
      expect(tempAudioFile.existsSync(), isTrue);

      final survey = SurveyQueueItem(
        surveyId: 'srv-withdraw-test-99',
        campaignId: 'camp-pune-2026',
        tenantId: 'tenant-mh',
        surveyorId: 'usr-surv-01',
        state: QueueState.uploaded,
        localAudioPath: tempAudioFile.path,
        audioSha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        fileSizeBytes: 32,
        consentId: 'cns-with-99',
        consentLanguage: 'en',
        consentNoticeVersion: '1.0.0',
        consentMethod: 'written_signature',
        consentGrantedAt: DateTime.now(),
        gpsSamplesJson: '[]',
        retryCount: 0,
        createdAt: DateTime.now(),
        updatedAt: DateTime.now(),
      );
      await db.insertOrUpdate(survey);

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            databaseProvider.overrideWithValue(db),
            apiClientProvider.overrideWithValue(mockApi),
            authProvider.overrideWith(() => AuthNotifier()),
          ],
          child: const MaterialApp(
            home: SurveyDetailScreen(surveyId: 'srv-withdraw-test-99'),
          ),
        ),
      );

      await tester.pump();
      await tester.pump(const Duration(milliseconds: 300));

      // Scroll and Tap Citizen Withdrawal Request
      final withdrawBtn = find.text('Process Citizen Withdrawal Request');
      expect(withdrawBtn, findsOneWidget);
      await tester.ensureVisible(withdrawBtn);
      await tester.pumpAndSettle();
      await tester.tap(withdrawBtn);
      await tester.pumpAndSettle();

      // Verify modal dialog
      expect(find.text('Process Consent Withdrawal?'), findsOneWidget);
      await tester.tap(find.text('Confirm Purge'));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 500));

      // Verify local audio file physically shredded
      expect(tempAudioFile.existsSync(), isFalse);

      // Verify backend withdrawal API called
      expect(mockApi.withdrawConsentCalled, isTrue);

      // Verify database updated to WITHDRAWN
      final updatedSurvey = await db.getSurvey('srv-withdraw-test-99');
      expect(updatedSurvey?.state, equals(QueueState.withdrawn));

      // Verify audit event recorded
      final auditEvents = await db.getAuditEvents(targetId: 'srv-withdraw-test-99');
      expect(auditEvents.length, equals(1));
      expect(auditEvents.first.eventType, equals('consent_withdrawn'));

      // Clean up tempDir
      if (tempDir.existsSync()) {
        tempDir.deleteSync(recursive: true);
      }
    });

    testWidgets('TSK-5.4: SyncDaemonService uploads unsynced audit events and access logs', (tester) async {
      // Record unsynced audit event and access log
      await db.recordAuditEvent(
        AuditEvent(
          eventId: 'evt-sync-01',
          eventType: 'classification_corrected',
          actorId: 'usr-sup-01',
          targetId: 'cls-123',
          fieldName: 'topic',
          newValue: 'Water',
          reason: 'Correct topic',
          createdAt: DateTime.now(),
        ),
      );

      await db.recordAccessLog(
        EvidenceAccessLog(
          logId: 'log-sync-01',
          surveyId: 'srv-123',
          classificationId: 'cls-123',
          userId: 'usr-sup-01',
          startMs: 0,
          endMs: 3000,
          accessType: 'clip_playback',
          accessedAt: DateTime.now(),
        ),
      );

      final unsyncedAuditBefore = await db.getUnsyncedAuditEvents();
      final unsyncedLogsBefore = await db.getUnsyncedAccessLogs();
      expect(unsyncedAuditBefore.length, equals(1));
      expect(unsyncedLogsBefore.length, equals(1));

      final container = ProviderContainer(
        overrides: [
          databaseProvider.overrideWithValue(db),
          apiClientProvider.overrideWithValue(mockApi),
        ],
      );

      // Trigger daemon sync
      await container.read(syncDaemonProvider.notifier).syncPendingUploads();

      // Verify API was called
      expect(mockApi.syncAuditEventsCalled, isTrue);
      expect(mockApi.syncAccessLogsCalled, isTrue);

      // Verify events and logs are now marked synced
      final unsyncedAuditAfter = await db.getUnsyncedAuditEvents();
      final unsyncedLogsAfter = await db.getUnsyncedAccessLogs();
      expect(unsyncedAuditAfter.isEmpty, isTrue);
      expect(unsyncedLogsAfter.isEmpty, isTrue);
    });
  });
}
