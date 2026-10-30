import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:field_survey_app/app/app.dart';
import 'package:field_survey_app/features/auth/presentation/auth_notifier.dart';
import 'package:field_survey_app/features/auth/domain/auth_models.dart';

class SurveyorAuthNotifier extends AuthNotifier {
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

class SupervisorAuthNotifier extends AuthNotifier {
  @override
  AuthState build() => const AuthState(
    user: AuthUser(
      id: 'usr-sup-01',
      name: 'Supervisor Vikram',
      email: 'vikram@fieldsurvey.internal',
      role: UserRole.supervisor,
      tenantId: 'tenant-alpha',
      campaignId: 'camp-default-1',
    ),
  );
}

class UnauthenticatedAuthNotifier extends AuthNotifier {
  @override
  AuthState build() => const AuthState(user: null);
}

void main() {
  testWidgets(
    'Authenticated surveyor sees Home screen with bottom navigation',
    (tester) async {
      await tester.pumpWidget(
        ProviderScope(
          overrides: [authProvider.overrideWith(() => SurveyorAuthNotifier())],
          child: const FieldSurveyApp(),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Field Survey Engine'), findsOneWidget);
      expect(find.text('Home'), findsOneWidget);
      expect(find.text('Queue'), findsOneWidget);
      expect(find.text('Settings'), findsOneWidget);
      // Evidence & Review tabs should NOT appear for regular surveyor (Product Rule 5 / ADR-002)
      expect(find.text('Evidence'), findsNothing);
      expect(find.text('Review'), findsNothing);
    },
  );

  testWidgets('Supervisor role shows Review tab in bottom navigation', (
    tester,
  ) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [authProvider.overrideWith(() => SupervisorAuthNotifier())],
        child: const FieldSurveyApp(),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Review'), findsOneWidget);
  });

  testWidgets('Unauthenticated user is redirected to Login Screen', (
    tester,
  ) async {
    await tester.pumpWidget(const ProviderScope(child: FieldSurveyApp()));
    await tester.pumpAndSettle();

    expect(find.text('Surveyor Sign-In'), findsOneWidget);
    expect(find.text('Sign In'), findsOneWidget);
  });
}
