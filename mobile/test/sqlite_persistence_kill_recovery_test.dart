import 'dart:io';
import 'package:flutter_test/flutter_test.dart';
import 'package:field_survey_app/core/database/survey_database.dart';
import 'package:field_survey_app/features/queue/queue_models.dart';

void main() {
  test('SqliteSurveyDatabase survives simulated app kill and restart', () async {
    final tempDbFile = File('${Directory.systemTemp.path}/test_survey_persistence_${DateTime.now().millisecondsSinceEpoch}.db');
    if (tempDbFile.existsSync()) {
      tempDbFile.deleteSync();
    }

    try {
      // 1. Session 1: App creates survey while offline
      final dbSession1 = SqliteSurveyDatabase.openFile(tempDbFile.path);

      final item = SurveyQueueItem(
        surveyId: 'survey-persist-100',
        campaignId: 'camp-pune-south',
        tenantId: 'tenant-alpha',
        surveyorId: 'usr-surv-01',
        state: QueueState.recorded,
        localAudioPath: '/sandbox/audio/survey-100.wav',
        audioSha256: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
        fileSizeBytes: 2048500,
        consentId: 'consent-999',
        consentLanguage: 'mr',
        consentNoticeVersion: 'v2025.1',
        consentMethod: 'affirmative_tap',
        consentGrantedAt: DateTime.now().toUtc(),
        gpsSamplesJson: '[{"lat": 18.5204, "lng": 73.8567, "accuracy_m": 4.5}]',
        retryCount: 0,
        lastError: null,
        createdAt: DateTime.now().toUtc(),
        updatedAt: DateTime.now().toUtc(),
      );

      await dbSession1.insertOrUpdate(item);
      await dbSession1.updateState('survey-persist-100', QueueState.queued);

      // Verify Session 1 stored item
      final s1Item = await dbSession1.getSurvey('survey-persist-100');
      expect(s1Item, isNotNull);
      expect(s1Item!.state, QueueState.queued);
      expect(s1Item.consentLanguage, 'mr');

      // Simulate abrupt App Kill: dispose/close database
      dbSession1.close();

      // 2. Session 2: App restarts and reconnects to disk database
      final dbSession2 = SqliteSurveyDatabase.openFile(tempDbFile.path);

      final recoveredItem = await dbSession2.getSurvey('survey-persist-100');
      expect(recoveredItem, isNotNull);
      expect(recoveredItem!.surveyId, 'survey-persist-100');
      expect(recoveredItem.campaignId, 'camp-pune-south');
      expect(recoveredItem.state, QueueState.queued);
      expect(recoveredItem.fileSizeBytes, 2048500);
      expect(recoveredItem.audioSha256, '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08');

      // Test pending uploads retrieval
      final pending = await dbSession2.getPendingUploads();
      expect(pending.length, 1);
      expect(pending.first.surveyId, 'survey-persist-100');

      dbSession2.close();
    } finally {
      try {
        if (tempDbFile.existsSync()) {
          tempDbFile.deleteSync();
        }
      } catch (_) {
        // Windows file lock release timing in unit test
      }
    }
  });
}
