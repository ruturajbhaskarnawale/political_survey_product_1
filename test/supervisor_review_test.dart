import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:field_survey_app/features/surveys/supervisor_review_screen.dart';

void main() {
  testWidgets('F7: Supervisor Review screen renders queue and executes correction', (WidgetTester tester) async {
    final queue = [
      const ReviewQueueItem(
        classificationId: 'class-rev-001',
        surveyId: 'survey-999',
        relevance: 'relevant',
        sentiment: 'negative',
        topic: 'Roads',
        evidenceText: 'Potholes on main avenue',
        startMs: 0,
        endMs: 3000,
        confidence: 0.55,
        reviewStatus: 'needs_review',
        surveyorId: 'surveyor-12',
        fraudLevel: 'high',
        fraudReasons: ['MOCK_GPS_DETECTED'],
      ),
    ];

    String? correctedId;
    String? correctedTopic;
    String? correctionReason;

    await tester.pumpWidget(
      MaterialApp(
        home: SupervisorReviewScreen(
          items: queue,
          onCorrect: (id, field, newVal, reason) async {
            correctedId = id;
            correctedTopic = newVal;
            correctionReason = reason;
          },
        ),
      ),
    );

    // Verify queue displays low-confidence item and fraud level badge
    expect(find.text('Supervisor Review Queue (1)'), findsOneWidget);
    expect(find.text('Potholes on main avenue'), findsOneWidget);
    expect(find.text('55%'), findsOneWidget);
    expect(find.text('FRAUD RISK: HIGH'), findsOneWidget);

    // Tap review button
    await tester.tap(find.text('Review'));
    await tester.pumpAndSettle();

    // Verify dialog appears
    expect(find.text('Supervisor Correction (F7)'), findsOneWidget);

    // Enter topic correction and mandatory audit reason
    await tester.enterText(find.byType(TextField).at(0), 'Potholes and Road Damage');
    await tester.enterText(find.byType(TextField).at(1), 'Confirmed drainage overflow caused potholes');
    await tester.tap(find.text('Save Correction & Audit Log'));
    await tester.pumpAndSettle();

    // Verify correction callback fired
    expect(correctedId, equals('class-rev-001'));
    expect(correctedTopic, equals('Potholes and Road Damage'));
    expect(correctionReason, equals('Confirmed drainage overflow caused potholes'));
  });
}
