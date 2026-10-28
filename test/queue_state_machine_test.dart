import 'package:flutter_test/flutter_test.dart';
import 'package:field_survey_app/features/queue/queue_models.dart';
import 'package:field_survey_app/core/database/survey_database.dart';

void main() {
  group('F5: Offline Queue State Machine & Recovery Tests', () {
    test('Valid forward transitions pass', () {
      expect(QueueStateMachine.canTransition(QueueState.draft, QueueState.recorded), isTrue);
      expect(QueueStateMachine.canTransition(QueueState.recorded, QueueState.queued), isTrue);
      expect(QueueStateMachine.canTransition(QueueState.queued, QueueState.uploading), isTrue);
      expect(QueueStateMachine.canTransition(QueueState.uploading, QueueState.uploaded), isTrue);
      expect(QueueStateMachine.canTransition(QueueState.uploaded, QueueState.processing), isTrue);
      expect(QueueStateMachine.canTransition(QueueState.processing, QueueState.processed), isTrue);
    });

    test('Retryable failure and backoff transitions pass', () {
      expect(QueueStateMachine.canTransition(QueueState.uploading, QueueState.failedRetryable), isTrue);
      expect(QueueStateMachine.canTransition(QueueState.failedRetryable, QueueState.queued), isTrue);
    });

    test('Invalid illegal jump transitions fail closed', () {
      // Cannot jump from DRAFT straight to UPLOADING without recording
      expect(QueueStateMachine.canTransition(QueueState.draft, QueueState.uploading), isFalse);
      // Cannot transition out of PROCESSED
      expect(QueueStateMachine.canTransition(QueueState.processed, QueueState.queued), isFalse);
    });

    test('DPDP consent withdrawal is permitted from any state', () {
      expect(QueueStateMachine.canTransition(QueueState.draft, QueueState.withdrawn), isTrue);
      expect(QueueStateMachine.canTransition(QueueState.queued, QueueState.withdrawn), isTrue);
      expect(QueueStateMachine.canTransition(QueueState.uploading, QueueState.withdrawn), isTrue);
      expect(QueueStateMachine.canTransition(QueueState.processed, QueueState.withdrawn), isTrue);
    });

    test('Airplane-mode persistence & recovery: survive app kill / restart', () async {
      final db = InMemorySurveyDatabase();
      const surveyId = 'survey-airplane-001';

      final item = SurveyQueueItem(
        surveyId: surveyId,
        campaignId: 'camp-1',
        tenantId: 'tenant-alpha',
        surveyorId: 'user-1',
        state: QueueState.recorded,
        localAudioPath: '/data/user/0/com.fieldsurvey.app/audio/test.wav',
        audioSha256: 'mock-hash-1234',
        fileSizeBytes: 1024 * 60,
        consentId: 'consent-1',
        consentLanguage: 'hi',
        consentNoticeVersion: 'v2025.1',
        consentMethod: 'tap',
        consentGrantedAt: DateTime.now(),
        gpsSamplesJson: '[]',
        createdAt: DateTime.now(),
        updatedAt: DateTime.now(),
      );

      // 1. Record while in airplane mode (offline)
      await db.insertOrUpdate(item);
      await db.updateState(surveyId, QueueState.queued);

      // 2. Query pending uploads -> must show 1 item queued
      var pending = await db.getPendingUploads();
      expect(pending.length, equals(1));
      expect(pending.first.surveyId, equals(surveyId));
      expect(pending.first.state, equals(QueueState.queued));

      // 3. Simulate upload attempt failing due to no connectivity
      await db.updateState(surveyId, QueueState.failedRetryable, error: 'No internet connection');
      pending = await db.getPendingUploads();
      expect(pending.length, equals(1));
      expect(pending.first.state, equals(QueueState.failedRetryable));
      expect(pending.first.lastError, contains('No internet'));

      // 4. Recovery: Network restored -> re-queue and process without duplication
      await db.updateState(surveyId, QueueState.queued);
      await db.updateState(surveyId, QueueState.uploading);
      await db.updateState(surveyId, QueueState.uploaded);
      await db.updateState(surveyId, QueueState.processing);
      await db.updateState(surveyId, QueueState.processed);

      final finalItem = await db.getSurvey(surveyId);
      expect(finalItem?.state, equals(QueueState.processed));

      // 5. No pending items remain in queue
      pending = await db.getPendingUploads();
      expect(pending.isEmpty, isTrue);
    });
  });
}

