import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:field_survey_app/features/surveys/survey_results_view.dart';

void main() {
  testWidgets('F1: Tapping any classified issue shows clip playback with correct timestamps', (WidgetTester tester) async {
    const segments = [
      ResultSegment(
        classificationId: 'class-001',
        relevance: 'relevant',
        sentiment: 'negative',
        topic: 'Roads & Infrastructure',
        evidenceText: 'The road in front of our house is broken',
        startMs: 0,
        endMs: 3500,
        confidence: 0.92,
      ),
      ResultSegment(
        classificationId: 'class-002',
        relevance: 'off_topic',
        sentiment: 'neutral',
        topic: 'Sports Talk',
        evidenceText: 'Did you see the cricket match yesterday?',
        startMs: 3500,
        endMs: 6800,
        confidence: 0.88,
      ),
    ];

    await tester.pumpWidget(
      const MaterialApp(
        home: SurveyResultsViewScreen(
          surveyId: 'survey-12345678',
          segments: segments,
        ),
      ),
    );

    // Verify both issues render with correct tags
    expect(find.text('The road in front of our house is broken'), findsOneWidget);
    expect(find.text('RELEVANT'), findsOneWidget);
    expect(find.text('OFF_TOPIC'), findsOneWidget);

    // Tap play on the first clip (F1 Acceptance Criteria: click-to-play)
    await tester.tap(find.byIcon(Icons.play_circle_fill).first);
    await tester.pump();

    // Verify playback snackbar triggered with exact timestamp interval [0.0s - 3.5s]
    expect(find.textContaining('Playing clip [0.0s - 3.5s]'), findsOneWidget);
  });
}

