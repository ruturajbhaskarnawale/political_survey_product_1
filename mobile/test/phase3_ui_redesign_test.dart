import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:field_survey_app/core/design/lite_mode_provider.dart';
import 'package:field_survey_app/core/design/components/language_pill_selector.dart';
import 'package:field_survey_app/core/design/components/consent_choice_buttons.dart';
import 'package:field_survey_app/core/design/components/progress_ring.dart';
import 'package:field_survey_app/core/design/components/waveform_view.dart';
import 'package:field_survey_app/core/design/components/connectivity_badge.dart';
import 'package:field_survey_app/features/consent/presentation/consent_screen.dart';
import 'package:field_survey_app/features/home/presentation/home_screen.dart';

class ActiveLiteModeNotifier extends LiteModeNotifier {
  @override
  bool build() => true;
}

void main() {
  group('Phase 3: UI Redesign & Atomic Component Tests', () {
    testWidgets('1. LanguagePillSelector displays all 3 languages without text-wrapping bug', (tester) async {
      String selected = 'en';

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: StatefulBuilder(
              builder: (context, setState) {
                return LanguagePillSelector(
                  selectedLanguage: selected,
                  onLanguageSelected: (lang) {
                    setState(() => selected = lang);
                  },
                );
              },
            ),
          ),
        ),
      );

      // Verify all 3 options are displayed cleanly with full text
      expect(find.text('English'), findsOneWidget);
      expect(find.text('हिन्दी'), findsOneWidget);
      expect(find.text('मराठी'), findsOneWidget);

      // Verify no broken "Englis\nh" text exists anywhere
      expect(find.textContaining('Englis\n'), findsNothing);

      // Tap Hindi pill
      await tester.tap(find.text('हिन्दी'));
      await tester.pump();
      expect(selected, equals('hi'));
    });

    testWidgets('2. ConsentChoiceButtons enforces Rule 7: Equal Visual Weight', (tester) async {
      bool agreed = false;
      bool declined = false;

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: ConsentChoiceButtons(
              agreeLabel: 'I Agree / सहमत हूँ',
              declineLabel: 'I Decline / असहमत',
              onAgree: () => agreed = true,
              onDecline: () => declined = true,
            ),
          ),
        ),
      );

      // Both buttons must exist
      final agreeFinder = find.widgetWithText(OutlinedButton, 'I Agree / सहमत हूँ');
      final declineFinder = find.widgetWithText(OutlinedButton, 'I Decline / असहमत');
      expect(agreeFinder, findsOneWidget);
      expect(declineFinder, findsOneWidget);

      final OutlinedButton agreeBtn = tester.widget(agreeFinder);
      final OutlinedButton declineBtn = tester.widget(declineFinder);

      // Both buttons are OutlinedButtons with neutral styling (no primary filled accent nudging user)
      expect(agreeBtn.runtimeType, equals(declineBtn.runtimeType));

      // Tap agree
      await tester.tap(agreeFinder);
      expect(agreed, isTrue);

      // Tap decline
      await tester.tap(declineFinder);
      expect(declined, isTrue);
    });

    testWidgets('3. ProgressRing accurately formats ratio and daily quota', (tester) async {
      await tester.pumpWidget(
        const MaterialApp(
          home: Scaffold(
            body: ProgressRing(
              completed: 14,
              target: 20,
            ),
          ),
        ),
      );

      expect(find.text('70%'), findsOneWidget);
      expect(find.text('14 of 20 households completed today'), findsOneWidget);
      expect(find.byType(CircularProgressIndicator), findsOneWidget);
    });

    testWidgets('4a. WaveformView renders animated custom painter in standard mode', (tester) async {
      await tester.pumpWidget(
        const ProviderScope(
          child: MaterialApp(
            home: Scaffold(
              body: WaveformView(amplitude: 0.8, isRecording: true),
            ),
          ),
        ),
      );

      final waveformFinder = find.byType(WaveformView);
      final customPaintFinder = find.descendant(of: waveformFinder, matching: find.byType(CustomPaint));
      expect(customPaintFinder, findsOneWidget);
      expect(find.text('Capturing Audio (Lite Mode)'), findsNothing);
    });

    testWidgets('4b. WaveformView gracefully degrades in Lite Mode to conserve battery', (tester) async {
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            liteModeProvider.overrideWith(() => ActiveLiteModeNotifier()),
          ],
          child: const MaterialApp(
            home: Scaffold(
              body: WaveformView(amplitude: 0.8, isRecording: true),
            ),
          ),
        ),
      );

      final waveformFinder = find.byType(WaveformView);
      final liteCustomPaintFinder = find.descendant(of: waveformFinder, matching: find.byType(CustomPaint));
      expect(liteCustomPaintFinder, findsNothing);
      expect(find.text('Capturing Audio (Lite Mode)'), findsOneWidget);
    });

    testWidgets('5. ConnectivityBadge pairs color with icon and text (Rule 6)', (tester) async {
      await tester.pumpWidget(
        const MaterialApp(
          home: Scaffold(
            body: ConnectivityBadge(isOnline: true),
          ),
        ),
      );

      // Online status has both icon and text
      expect(find.byIcon(Icons.wifi), findsOneWidget);
      expect(find.text('Online (4G)'), findsOneWidget);

      await tester.pumpWidget(
        const MaterialApp(
          home: Scaffold(
            body: ConnectivityBadge(isOnline: false),
          ),
        ),
      );

      // Offline status has both icon and text
      expect(find.byIcon(Icons.wifi_off), findsOneWidget);
      expect(find.text('Offline (Queued)'), findsOneWidget);
    });

    testWidgets('6. 200% Font Scale renders without overflow on HomeScreen and ConsentScreen', (tester) async {
      tester.view.platformDispatcher.textScaleFactorTestValue = 2.0;
      addTearDown(() => tester.view.platformDispatcher.clearTextScaleFactorTestValue());

      await tester.pumpWidget(
        const ProviderScope(
          child: MaterialApp(
            home: Scaffold(
              body: HomeScreen(),
            ),
          ),
        ),
      );
      await tester.pump();

      // Ensure no flutter overflow errors were thrown on HomeScreen
      expect(tester.takeException(), isNull);
      expect(find.text('Daily Field Quota'), findsOneWidget);

      await tester.pumpWidget(
        const ProviderScope(
          child: MaterialApp(
            home: Scaffold(
              body: ConsentScreen(),
            ),
          ),
        ),
      );
      await tester.pump();

      // Ensure no overflow on ConsentScreen with 200% font scaling
      expect(tester.takeException(), isNull);
      expect(find.text('Field Survey Consent Notice'), findsAtLeastNWidgets(1));
    });
  });
}
