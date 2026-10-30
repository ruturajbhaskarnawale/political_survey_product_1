import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:field_survey_app/core/database/database_provider.dart';
import 'package:field_survey_app/features/surveys/domain/survey_draft.dart';
import 'package:field_survey_app/features/surveys/presentation/assignment_screen.dart';
import 'package:field_survey_app/features/surveys/presentation/abandon_survey_dialog.dart';
import 'package:field_survey_app/features/consent/presentation/consent_receipt_screen.dart';
import 'package:field_survey_app/features/consent/presentation/consent_providers.dart';
import 'package:field_survey_app/features/recording/presentation/checklist_screen.dart';
import 'package:field_survey_app/features/recording/presentation/structured_survey_screen.dart';
import 'package:field_survey_app/features/recording/presentation/survey_review_screen.dart';
import 'package:field_survey_app/features/recording/domain/sensor_service.dart';
import 'package:field_survey_app/features/location/domain/location_service.dart';
import 'package:field_survey_app/features/queue/queue_models.dart';

class FakeLocationService extends LocationService {}

class MockMockGpsSensorService extends SensorService {
  MockMockGpsSensorService() : super(FakeLocationService());

  @override
  Future<SensorCheckReport> runDiagnostics() async {
    return const SensorCheckReport(
      micStatus: SensorCheckStatus.ok,
      locationStatus: SensorCheckStatus.ok,
      batteryStatus: SensorCheckStatus.ok,
      storageStatus: SensorCheckStatus.ok,
      isMockGpsDetected: true, // Mock GPS detected
      gpsAccuracyM: 5.0,
    );
  }
}

class MockConsentNotifier extends ConsentNotifier {
  @override
  bool build() => true;
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('Phase 3: Survey Flow Hardening & Questionnaire Completion Tests', () {
    testWidgets(
      'TSK-3.1: AssignmentScreen renders assigned targets and free-form action',
      (tester) async {
        await tester.pumpWidget(
          const ProviderScope(
            child: MaterialApp(
              home: AssignmentScreen(),
            ),
          ),
        );
        await tester.pumpAndSettle();

        expect(find.text('Household Selection'), findsOneWidget);
        expect(
          find.text('Start Free-Form / Walk-in Household'),
          findsOneWidget,
        );
        expect(
          find.text('House #402, Shanti Nagar, Lane 3'),
          findsOneWidget,
        );
        expect(
          find.text('House #405, Shanti Nagar, Lane 3'),
          findsOneWidget,
        );
      },
    );

    testWidgets(
      'TSK-3.2: ConsentReceiptScreen renders reference code and validates 10-digit mobile number',
      (tester) async {
        final container = ProviderContainer();
        addTearDown(container.dispose);

        container.read(surveyDraftProvider.notifier).startNewDraft(
          mode: 'assigned',
          householdAddress: 'House #402',
        );

        await tester.pumpWidget(
          UncontrolledProviderScope(
            container: container,
            child: const MaterialApp(
              home: ConsentReceiptScreen(),
            ),
          ),
        );
        await tester.pumpAndSettle();

        expect(find.text('DPDP Consent Reference Code'), findsOneWidget);
        expect(find.textContaining('PNE-'), findsWidgets);
        expect(
          find.text('Respondent Mobile Number (Optional):'),
          findsOneWidget,
        );

        // Try invalid 5-digit number
        await tester.enterText(find.byType(TextField), '12345');
        await tester.tap(find.text('Send Receipt (SMS / WhatsApp)'));
        await tester.pumpAndSettle();

        expect(
          find.text('Please enter a valid 10-digit Indian mobile number'),
          findsOneWidget,
        );

        // Enter valid 10-digit number
        await tester.enterText(find.byType(TextField), '9876543210');
        await tester.tap(find.text('Send Receipt (SMS / WhatsApp)'));
        await tester.pumpAndSettle();

        expect(find.text('Receipt Shared ✓'), findsOneWidget);
      },
    );

    testWidgets(
      'TSK-3.3: StructuredSurveyScreen renders demographics and policy concerns',
      (tester) async {
        await tester.pumpWidget(
          const ProviderScope(
            child: MaterialApp(
              home: StructuredSurveyScreen(),
            ),
          ),
        );
        await tester.pumpAndSettle();

        expect(find.text('Demographics & Questions'), findsOneWidget);
        expect(find.text('18-25'), findsOneWidget);
        expect(find.text('26-40'), findsOneWidget);
        expect(find.text('Female'), findsOneWidget);
        expect(find.text('Male'), findsOneWidget);
        expect(
          find.text('Drinking Water Availability & Quality'),
          findsOneWidget,
        );
        expect(
          find.text('Proceed with Audio Interview'),
          findsOneWidget,
        );
      },
    );

    testWidgets(
      'TSK-3.5: ChecklistScreen silently flags mock GPS without surveyor-facing FRAUD banner',
      (tester) async {
        await tester.pumpWidget(
          ProviderScope(
            overrides: [
              consentGrantedProvider.overrideWith(() => MockConsentNotifier()),
              sensorServiceProvider.overrideWithValue(
                MockMockGpsSensorService(),
              ),
            ],
            child: const MaterialApp(
              home: ChecklistScreen(),
            ),
          ),
        );
        await tester.pumpAndSettle();

        // Must NOT show surveyor-facing alarm banner (Rule 5 / GAP-05)
        expect(find.textContaining('FRAUD DETECTED'), findsNothing);
        // Diagnostics show neutral check items and allows proceeding
        expect(find.text('Pre-Recording Checklist'), findsOneWidget);
        expect(find.text('Proceed to Survey Questions'), findsOneWidget);
      },
    );

    testWidgets(
      'TSK-3.6: SurveyReviewScreen commits survey into SQLite queue',
      (tester) async {
        FlutterSecureStorage.setMockInitialValues({});
        final container = ProviderContainer();
        addTearDown(container.dispose);

        container.read(surveyDraftProvider.notifier).startNewDraft(
          mode: 'assigned',
          householdAddress: 'House #402, Shanti Nagar',
          householdHead: 'Ramesh Kulkarni',
        );

        container.read(surveyDraftProvider.notifier).updateDemographics(
          ageBracket: '26-40',
          gender: 'Female',
          primaryIssue: 'Drinking Water Availability & Quality',
        );

        final draftId = container.read(surveyDraftProvider)!.surveyId;

        await tester.pumpWidget(
          UncontrolledProviderScope(
            container: container,
            child: const MaterialApp(
              home: SurveyReviewScreen(),
            ),
          ),
        );
        await tester.pumpAndSettle();

        expect(find.text('Review & Enqueue'), findsOneWidget);
        expect(find.textContaining('House #402, Shanti Nagar'), findsOneWidget);
        expect(
          find.text('Confirm & Enqueue Survey'),
          findsOneWidget,
        );

        // Scroll and tap Enqueue
        await tester.scrollUntilVisible(
          find.text('Confirm & Enqueue Survey'),
          100,
        );
        await tester.tap(find.text('Confirm & Enqueue Survey'));
        await tester.pump(const Duration(milliseconds: 500));

        // Verify inserted into SQLite DB
        final db = container.read(databaseProvider);
        final item = await db.getSurvey(draftId);
        expect(item, isNotNull);
        expect(item?.surveyId, draftId);
        expect(item?.state, QueueState.queued);
      },
    );

    testWidgets(
      'TSK-3.4: AbandonSurveyDialog prompts confirmation modal before exit',
      (tester) async {
        await tester.pumpWidget(
          MaterialApp(
            home: Builder(
              builder: (context) => ElevatedButton(
                onPressed: () => showAbandonSurveyDialog(context),
                child: const Text('Open Modal'),
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();

        await tester.tap(find.text('Open Modal'));
        await tester.pumpAndSettle();

        expect(find.text('Discard Interview?'), findsOneWidget);
        expect(find.text('Continue Survey'), findsOneWidget);
        expect(find.text('Discard'), findsOneWidget);
      },
    );
  });
}
