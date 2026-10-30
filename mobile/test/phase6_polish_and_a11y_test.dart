import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:field_survey_app/core/design/lite_mode_provider.dart';
import 'package:field_survey_app/core/l10n/app_localizations.dart';
import 'package:field_survey_app/features/consent/presentation/consent_providers.dart';
import 'package:field_survey_app/features/consent/presentation/consent_screen.dart';
import 'package:field_survey_app/features/recording/presentation/structured_survey_screen.dart';
import 'package:field_survey_app/features/auth/presentation/app_lock_screen.dart';
import 'package:field_survey_app/features/home/presentation/home_providers.dart';

void main() {
  group('Phase 6: Polish, Accessibility & Performance Tests', () {
    testWidgets('TSK-6.1: Language Tri-Split decouples UI locale from respondent consent language', (tester) async {
      // Surveyor has UI in English ('en'), respondent speaks Marathi ('mr')
      final container = ProviderContainer(
        overrides: [
          selectedLanguageProvider.overrideWith(() => LanguageNotifier()),
          respondentLanguageProvider.overrideWith(() => RespondentLanguageNotifier()),
        ],
      );
      addTearDown(container.dispose);

      // Verify defaults
      expect(container.read(selectedLanguageProvider), equals('en'));
      expect(container.read(respondentLanguageProvider), equals('en'));

      await tester.pumpWidget(
        UncontrolledProviderScope(
          container: container,
          child: const MaterialApp(
            locale: Locale('en'),
            localizationsDelegates: AppLocalizations.localizationsDelegates,
            supportedLocales: AppLocalizations.supportedLocales,
            home: ConsentScreen(),
          ),
        ),
      );

      await tester.pumpAndSettle();

      // Verify UI has Respondent Language selector chips
      expect(find.text('Respondent Language:'), findsOneWidget);
      expect(find.text('मराठी'), findsOneWidget);
      expect(find.text('हिन्दी'), findsOneWidget);
      expect(find.text('English'), findsOneWidget);

      // Default notice is English
      expect(find.text('Field Survey Consent Notice'), findsWidgets);
      expect(find.text('Affirmative Consent: Tap to Agree'), findsOneWidget);

      // Switch respondent language to Marathi
      await tester.tap(find.text('मराठी'));
      await tester.pumpAndSettle();

      expect(container.read(respondentLanguageProvider), equals('mr'));
      expect(container.read(selectedLanguageProvider), equals('en')); // Surveyor UI untouched

      // Notice updates to Marathi while surveyor UI stays English
      expect(find.text('क्षेत्र सर्वेक्षण संमती सूचना'), findsWidgets);
      expect(find.text('Affirmative Consent: Tap to Agree'), findsOneWidget);

      // Switch respondent language to Hindi
      await tester.tap(find.text('हिन्दी'));
      await tester.pumpAndSettle();

      expect(container.read(respondentLanguageProvider), equals('hi'));
      expect(container.read(selectedLanguageProvider), equals('en')); // Surveyor UI untouched

      // Notice updates to Hindi
      expect(find.text('क्षेत्र सर्वेक्षण सहमति सूचना'), findsWidgets);
    });

    testWidgets('TSK-6.2: AppLocalizations supports all three statutory languages (en, hi, mr)', (tester) async {
      for (final locale in [const Locale('en'), const Locale('hi'), const Locale('mr')]) {
        late AppLocalizations l10n;
        await tester.pumpWidget(
          MaterialApp(
            locale: locale,
            localizationsDelegates: AppLocalizations.localizationsDelegates,
            supportedLocales: AppLocalizations.supportedLocales,
            home: Builder(
              builder: (context) {
                l10n = AppLocalizations.of(context)!;
                return Text(l10n.appTitle);
              },
            ),
          ),
        );
        await tester.pumpAndSettle();

        expect(l10n.appTitle.isNotEmpty, isTrue);
        expect(l10n.affirmativeConsent.isNotEmpty, isTrue);
        expect(l10n.declineConsent.isNotEmpty, isTrue);
        expect(l10n.onboardingWelcomeTitle.isNotEmpty, isTrue);
        expect(l10n.appLockTitle.isNotEmpty, isTrue);
        expect(l10n.demographicsTitle.isNotEmpty, isTrue);
        expect(l10n.surveysHubTitle.isNotEmpty, isTrue);
      }
    });

    testWidgets('TSK-6.3: A11Y-SCALE: Screens render cleanly at 200% font scale without RenderFlex overflow', (tester) async {
      // Set 200% text scaling
      tester.view.platformDispatcher.textScaleFactorTestValue = 2.0;
      addTearDown(() {
        tester.view.platformDispatcher.clearTextScaleFactorTestValue();
      });

      // Test StructuredSurveyScreen at 200% text scale
      await tester.pumpWidget(
        const ProviderScope(
          child: MaterialApp(
            home: MediaQuery(
              data: MediaQueryData(textScaler: TextScaler.linear(2.0)),
              child: StructuredSurveyScreen(),
            ),
          ),
        ),
      );

      await tester.pumpAndSettle();

      // Verify elements rendered without throwing RenderFlex overflow errors
      expect(find.text('Demographics & Questions'), findsOneWidget);
      expect(find.text('Proceed with Audio Interview'), findsOneWidget);
      expect(find.text('Submit Structured Data Only (No Audio)'), findsOneWidget);

      // Test AppLockScreen at 200% text scale
      await tester.pumpWidget(
        const ProviderScope(
          child: MaterialApp(
            home: MediaQuery(
              data: MediaQueryData(textScaler: TextScaler.linear(2.0)),
              child: AppLockScreen(),
            ),
          ),
        ),
      );

      await tester.pumpAndSettle();

      expect(find.text('Enter App PIN'), findsOneWidget);
      expect(find.text('Emergency Sign Out'), findsOneWidget);
    });

    testWidgets('TSK-6.4: LiteModeProvider toggles low-end device optimization profile', (tester) async {
      final container = ProviderContainer();
      addTearDown(container.dispose);

      expect(container.read(liteModeProvider), isFalse);

      container.read(liteModeProvider.notifier).toggle();
      expect(container.read(liteModeProvider), isTrue);

      container.read(liteModeProvider.notifier).setLiteMode(false);
      expect(container.read(liteModeProvider), isFalse);
    });
  });
}
