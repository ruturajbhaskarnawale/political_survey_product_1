import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:field_survey_app/core/security/secure_token_storage.dart';
import 'package:field_survey_app/features/auth/presentation/app_lock_notifier.dart';
import 'package:field_survey_app/features/auth/presentation/app_lock_screen.dart';
import 'package:field_survey_app/features/auth/presentation/onboarding_screen.dart';
import 'package:field_survey_app/features/auth/presentation/login_screen.dart';
import 'package:field_survey_app/features/splash/presentation/splash_screen.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('Phase 2: Entry Screens, Onboarding & App Lock Tests', () {
    testWidgets('TSK-2.1: SplashScreen renders branding and progress indicator', (
      tester,
    ) async {
      await tester.pumpWidget(
        const ProviderScope(
          child: MaterialApp(
            home: SplashScreen(),
          ),
        ),
      );

      expect(find.text('Field Survey Engine'), findsOneWidget);
      expect(
        find.text('Statutory Demographic & Civic Capture'),
        findsOneWidget,
      );
      expect(find.byType(CircularProgressIndicator), findsOneWidget);

      // Settle initialization timer
      await tester.pump(const Duration(milliseconds: 700));
    });

    testWidgets(
      'TSK-2.2: AppLockScreen renders numeric keypad and handles PIN unlock',
      (tester) async {
        FlutterSecureStorage.setMockInitialValues({});
        final storage = SecureTokenStorage();
        await storage.savePin('123456');

        final container = ProviderContainer();
        addTearDown(container.dispose);

        // Lock app
        container.read(appLockProvider.notifier).lockApp();
        expect(container.read(appLockProvider).isLocked, isTrue);

        await tester.pumpWidget(
          UncontrolledProviderScope(
            container: container,
            child: const MaterialApp(
              home: AppLockScreen(),
            ),
          ),
        );
        await tester.pumpAndSettle();

        expect(find.text('Enter App PIN'), findsOneWidget);
        expect(find.text('1'), findsOneWidget);
        expect(find.text('6'), findsOneWidget);

        // Tap 1, 2, 3, 4, 5, 6
        for (final digit in ['1', '2', '3', '4', '5', '6']) {
          await tester.tap(find.text(digit));
          await tester.pump();
        }
        await tester.pumpAndSettle();

        // App is unlocked
        expect(container.read(appLockProvider).isLocked, isFalse);
      },
    );

    testWidgets(
      'TSK-2.2: AppLockScreen 5 failed attempts triggers cooldown message',
      (tester) async {
        FlutterSecureStorage.setMockInitialValues({});
        final storage = SecureTokenStorage();
        await storage.savePin('999999');

        final container = ProviderContainer();
        addTearDown(container.dispose);

        container.read(appLockProvider.notifier).lockApp();

        await tester.pumpWidget(
          UncontrolledProviderScope(
            container: container,
            child: const MaterialApp(
              home: AppLockScreen(),
            ),
          ),
        );
        await tester.pumpAndSettle();

        // Enter wrong PIN 5 times
        for (int attempt = 0; attempt < 5; attempt++) {
          for (final digit in ['1', '1', '1', '1', '1', '1']) {
            await tester.tap(find.text(digit));
            await tester.pump();
          }
          await tester.pumpAndSettle();
        }

        expect(find.textContaining('Too many failed attempts'), findsOneWidget);
        expect(container.read(appLockProvider).isBlocked, isTrue);

        // Advance past cooldown timer to cleanly resolve pending timer
        await tester.pump(const Duration(seconds: 31));
      },
    );

    testWidgets('TSK-2.3: OnboardingScreen navigates across pages', (
      tester,
    ) async {
      await tester.pumpWidget(
        const ProviderScope(
          child: MaterialApp(
            home: OnboardingScreen(),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Field Survey Engine'), findsOneWidget);
      expect(find.text('Next: Permissions & Privacy'), findsOneWidget);

      // Tap next to permissions
      await tester.tap(find.text('Next: Permissions & Privacy'));
      await tester.pumpAndSettle();

      expect(find.text('Operational Permissions'), findsOneWidget);
      expect(find.text('Microphone Access'), findsOneWidget);
      expect(find.text('Next: Set Security PIN'), findsOneWidget);

      // Tap next to PIN setup
      await tester.tap(find.text('Next: Set Security PIN'));
      await tester.pumpAndSettle();

      expect(find.text('Create 6-Digit App PIN'), findsOneWidget);
    });

    testWidgets(
      'TSK-2.4: LoginScreen renders session expired banner when sessionExpired is true',
      (tester) async {
        await tester.pumpWidget(
          const ProviderScope(
            child: MaterialApp(
              home: LoginScreen(sessionExpired: true),
            ),
          ),
        );
        await tester.pumpAndSettle();

        expect(
          find.textContaining('Offline session expired after 72 hours'),
          findsOneWidget,
        );
      },
    );
  });
}
