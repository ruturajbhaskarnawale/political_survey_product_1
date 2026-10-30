import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:field_survey_app/core/database/survey_database.dart';
import 'package:field_survey_app/core/logging/app_logger.dart';
import 'package:field_survey_app/features/evidence/presentation/evidence_results_screen.dart';
import 'package:field_survey_app/features/review/presentation/supervisor_review_screen.dart';

void main() {
  group('Phase 4: Results, Review and Hardening Tests', () {
    testWidgets('1. Evidence Clip Playback logs immutable EvidenceAccessLog into SQLite DB', (tester) async {
      final db = SqliteSurveyDatabase.inMemory();
      const surveyId = 'srv-test-access-log-101';
      const segments = [
        ResultSegment(
          classificationId: 'cls-909',
          relevance: 'relevant',
          sentiment: 'negative',
          topic: 'Drinking Water Quality',
          evidenceText: 'The tap water has brown mud in it',
          startMs: 1500,
          endMs: 4200,
          confidence: 0.96,
        ),
      ];

      await tester.pumpWidget(
        MaterialApp(
          home: SurveyResultsViewScreen(
            surveyId: surveyId,
            segments: segments,
            database: db,
          ),
        ),
      );

      // Verify separate elements for Relevance, Sentiment, Topic, and Confidence
      expect(find.text('RELEVANT'), findsOneWidget);
      expect(find.byIcon(Icons.check_circle_outline), findsOneWidget);
      expect(find.text('NEGATIVE'), findsOneWidget);
      expect(find.byIcon(Icons.thumb_down_alt_outlined), findsOneWidget);
      expect(find.text('Topic: Drinking Water Quality'), findsOneWidget);
      expect(find.text('Confidence: 96%'), findsOneWidget);

      // Tap Play Clip button
      await tester.tap(find.byIcon(Icons.play_circle_fill));
      await tester.pump();

      // Verify playback snackbar triggered
      expect(find.textContaining('Playing clip [1.5s - 4.2s]'), findsOneWidget);

      // Query database to ensure EvidenceAccessLog was persisted
      final logs = await db.getAccessLogs(surveyId);
      expect(logs.length, equals(1));
      expect(logs.first.surveyId, equals(surveyId));
      expect(logs.first.classificationId, equals('cls-909'));
      expect(logs.first.startMs, equals(1500));
      expect(logs.first.endMs, equals(4200));
      expect(logs.first.accessType, equals('clip_playback'));
      db.close();
    });

    testWidgets('2. Supervisor Correction requires reason and logs AuditEvent into SQLite DB', (tester) async {
      final db = SqliteSurveyDatabase.inMemory();
      const queue = [
        ReviewQueueItem(
          classificationId: 'rev-audit-01',
          surveyId: 'srv-audit-500',
          relevance: 'uncertain',
          sentiment: 'negative',
          topic: 'Electricity',
          evidenceText: 'Power cuts last for over 6 hours daily.',
          startMs: 500,
          endMs: 3800,
          confidence: 0.58,
          reviewStatus: 'pending',
          surveyorId: 'usr-surv-77',
          fraudLevel: 'low',
        ),
      ];

      await tester.pumpWidget(
        MaterialApp(
          home: SupervisorReviewScreen(
            items: queue,
            database: db,
          ),
        ),
      );

      // Tap Review
      await tester.tap(find.text('Review'));
      await tester.pumpAndSettle();

      // Dialog appears
      expect(find.text('Supervisor Correction (F7)'), findsOneWidget);

      // Enter corrected topic and mandatory audit reason
      await tester.enterText(find.byType(TextField).at(0), 'Unscheduled Power Outages');
      await tester.enterText(find.byType(TextField).at(1), 'Specific civic complaint regarding transformer failure');

      // Save
      await tester.tap(find.text('Save Correction & Audit Log'));
      await tester.pumpAndSettle();

      // Verify AuditEvent in persistent database
      final events = await db.getAuditEvents(targetId: 'rev-audit-01');
      expect(events.length, equals(1));
      expect(events.first.targetId, equals('rev-audit-01'));
      expect(events.first.fieldName, equals('topic'));
      expect(events.first.oldValue, equals('Electricity'));
      expect(events.first.newValue, equals('Unscheduled Power Outages'));
      expect(events.first.reason, equals('Specific civic complaint regarding transformer failure'));
      expect(events.first.eventType, equals('classification_corrected'));
      db.close();
    });

    test('3. Privacy & PII Scrubbing: AppLogger redacts audio paths, GPS coordinates, and JWTs', () {
      const rawAudioMessage = 'Saved audio to /data/user/0/com.fieldsurvey/app_flutter/audio_99.wav successfully';
      final cleanAudio = AppLogger.redact(rawAudioMessage);
      expect(cleanAudio, isNot(contains('/data/user/0/com.fieldsurvey/app_flutter/audio_99.wav')));
      expect(cleanAudio, contains('[AUDIO_PATH_REDACTED]'));

      const rawGpsMessage = 'Fix captured at 18.520430, 73.856743 with accuracy 4.2m';
      final cleanGps = AppLogger.redact(rawGpsMessage);
      expect(cleanGps, isNot(contains('18.520430, 73.856743')));
      expect(cleanGps, contains('[GPS_COORDINATES_REDACTED]'));

      const rawTokenMessage = 'Auth header set Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.do_not_log_this';
      final cleanToken = AppLogger.redact(rawTokenMessage);
      expect(cleanToken, isNot(contains('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9')));
      expect(cleanToken, contains('[TOKEN_REDACTED]'));
    });
  });
}

