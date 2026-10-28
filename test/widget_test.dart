import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:field_survey_app/app/app.dart';

void main() {
  testWidgets('App renders Home Screen with language selector and survey buttons', (WidgetTester tester) async {
    await tester.pumpWidget(
      const ProviderScope(
        child: FieldSurveyApp(),
      ),
    );

    expect(find.text('Field Survey Engine'), findsOneWidget);
    expect(find.text('Start New Household Survey'), findsOneWidget);
    expect(find.text('View Offline Queue Status'), findsOneWidget);
  });
}
