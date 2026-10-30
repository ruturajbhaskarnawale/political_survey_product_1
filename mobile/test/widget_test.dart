import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:field_survey_app/app/app.dart';
import 'package:field_survey_app/features/auth/presentation/auth_notifier.dart';
import 'package:field_survey_app/features/auth/domain/auth_models.dart';

class MockSurveyorNotifier extends AuthNotifier {
  @override
  AuthState build() => const AuthState(
    user: AuthUser(
      id: 'usr-surveyor-01',
      name: 'Priya Sharma',
      email: 'priya.sharma@fieldsurvey.internal',
      role: UserRole.surveyor,
      tenantId: 'tenant-alpha',
      campaignId: 'camp-default-1',
    ),
  );
}

void main() {
  testWidgets(
    'App renders Home Screen with language selector and survey buttons',
    (WidgetTester tester) async {
      await tester.pumpWidget(
        ProviderScope(
          overrides: [authProvider.overrideWith(() => MockSurveyorNotifier())],
          child: const FieldSurveyApp(),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Field Survey Engine'), findsOneWidget);
      expect(find.text('Start New Household Survey'), findsOneWidget);
      expect(find.text('View Offline Queue Status'), findsOneWidget);
    },
  );
}
