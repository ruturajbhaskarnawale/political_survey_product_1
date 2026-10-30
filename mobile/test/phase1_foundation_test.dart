import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:field_survey_app/app/app.dart';
import 'package:field_survey_app/features/auth/domain/auth_models.dart';
import 'package:field_survey_app/features/auth/presentation/auth_notifier.dart';
import 'package:field_survey_app/core/security/secure_token_storage.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class MockTokenStorageSurveyorNotifier extends AuthNotifier {
  @override
  AuthState build() => const AuthState(
    user: AuthUser(
      id: 'usr-surv-99',
      name: 'Rohan Deshmukh',
      email: 'rohan.deshmukh@fieldsurvey.internal',
      role: UserRole.surveyor,
      tenantId: 'tenant-beta',
      campaignId: 'camp-pune-2026',
    ),
  );
}

class MockTokenStorageSupervisorNotifier extends AuthNotifier {
  @override
  AuthState build() => const AuthState(
    user: AuthUser(
      id: 'usr-sup-88',
      name: 'Meera Kulkarni',
      email: 'meera.kulkarni@fieldsurvey.internal',
      role: UserRole.supervisor,
      tenantId: 'tenant-beta',
      campaignId: 'camp-pune-2026',
    ),
  );
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('Phase 1 Foundation: Auth, Roles & Stateful Navigation', () {
    test('TSK-1.2: Server-derived role derivation in AuthNotifier', () async {
      FlutterSecureStorage.setMockInitialValues({});
      final container = ProviderContainer();
      addTearDown(container.dispose);

      final notifier = container.read(authProvider.notifier);

      // Surveyor email derives UserRole.surveyor
      final survOk = await notifier.login(
        'arun.patil@fieldsurvey.internal',
        'Secret123!',
      );
      expect(survOk, isTrue);
      expect(container.read(authProvider).user?.role, UserRole.surveyor);

      // Supervisor email derives UserRole.supervisor
      final supOk = await notifier.login(
        'supervisor.anita@fieldsurvey.internal',
        'Secret123!',
      );
      expect(supOk, isTrue);
      expect(container.read(authProvider).user?.role, UserRole.supervisor);
    });

    test('TSK-1.3: SecureTokenStorage 72-hour session expiration rule', () async {
      FlutterSecureStorage.setMockInitialValues({});
      final storage = SecureTokenStorage();

      await storage.saveAuthSession(
        accessToken: 'mock-jwt-token-123',
        refreshToken: 'mock-refresh-token-456',
        tenantId: 'tenant-alpha',
        userId: 'usr-100',
        role: 'surveyor',
        name: 'Field Worker',
        email: 'worker@fieldsurvey.internal',
      );

      // Session restored within 72h
      final userValid = await storage.restoreUser(
        maxOffline: const Duration(hours: 72),
      );
      expect(userValid, isNotNull);
      expect(userValid?.id, 'usr-100');
      expect(userValid?.role, UserRole.surveyor);

      // Session expired when maxOffline is 0 seconds
      final userExpired = await storage.restoreUser(
        maxOffline: const Duration(seconds: 0),
      );
      expect(userExpired, isNull);
    });

    testWidgets(
      'TSK-1.4: Surveyor navigation shell isolates Evidence and Review tabs',
      (tester) async {
        await tester.pumpWidget(
          ProviderScope(
            overrides: [
              authProvider.overrideWith(
                () => MockTokenStorageSurveyorNotifier(),
              ),
            ],
            child: const FieldSurveyApp(),
          ),
        );
        await tester.pumpAndSettle();

        // Surveyor sees Home, Queue, and Settings
        expect(find.text('Home'), findsOneWidget);
        expect(find.text('Queue'), findsOneWidget);
        expect(find.text('Settings'), findsOneWidget);

        // Surveyor CANNOT see Evidence or Review tabs (strictly enforced per Rule 5 & ADR-002)
        expect(find.text('Evidence'), findsNothing);
        expect(find.text('Review'), findsNothing);
      },
    );

    testWidgets(
      'TSK-1.4: Supervisor navigation shell includes Review tab',
      (tester) async {
        await tester.pumpWidget(
          ProviderScope(
            overrides: [
              authProvider.overrideWith(
                () => MockTokenStorageSupervisorNotifier(),
              ),
            ],
            child: const FieldSurveyApp(),
          ),
        );
        await tester.pumpAndSettle();

        expect(find.text('Home'), findsOneWidget);
        expect(find.text('Queue'), findsOneWidget);
        expect(find.text('Review'), findsOneWidget);
        expect(find.text('Settings'), findsOneWidget);
        // Evidence is isolated from top navigation bar
        expect(find.text('Evidence'), findsNothing);
      },
    );
  });
}
