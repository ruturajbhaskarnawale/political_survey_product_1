# Mobile User Journey & Flow Audit

**Audit Date**: 2026-10-29  
**Target Codebase**: `mobile/lib/`  
**Evaluation Scope**: 14 Critical User & System Journeys  
**Auditor**: Senior Flutter Engineer & UX Architect  

---

## 1. Journey Walkthroughs & Step-by-Step Analysis

Each journey is walked line-by-line through the codebase, verifying state transitions, UI feedback, dead ends, and missing screens.

---

### Journey 1: First Launch & App Initialization
- **Expected**: Splash screen displays → startup gate verifies secure storage, database migrations, app update status → onboarding screens introduce app permissions → user arrives at Login.
- **Code Inspection**:
  - [router.dart:25](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/router.dart#L25): `initialLocation: authState.isAuthenticated ? '/' : '/login'`.
  - [auth_notifier.dart:32](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/auth/presentation/auth_notifier.dart#L32): Initializes with `AuthState(user: null)`.
- **Verified Behavior**:
  - Immediately renders `LoginScreen` without any splash, database preparation, or onboarding.
  - No check for required app permissions upfront.
- **Dead Ends & Missing Screens**:
  - Missing Splash screen.
  - Missing Onboarding screen.
  - Missing startup diagnostics / forced-update gate.

---

### Journey 2: Surveyor Sign-In (Authentication)
- **Expected**: Surveyor enters email & password → backend authenticates and returns JWT + server-assigned role → session stored in secure hardware storage → user routed to Home.
- **Code Inspection**:
  - [login_screen.dart:18-23](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/auth/presentation/login_screen.dart#L18-L23): Pre-fills credentials `priya.sharma@fieldsurvey.internal` and `Password123!`.
  - [login_screen.dart:141-173](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/auth/presentation/login_screen.dart#L141-L173): Renders a `DropdownButtonFormField<UserRole>` allowing the user to pick `Field Surveyor`, `Field Supervisor`, `Campaign Analyst`, or `System Administrator`.
  - [auth_notifier.dart:41-61](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/auth/presentation/auth_notifier.dart#L41-L61): Executes `await Future.delayed(const Duration(milliseconds: 300))`. Fakes user creation with hardcoded `tenantId: 'tenant-alpha'` and `campaignId: 'camp-default-1'`.
  - [secure_token_storage.dart](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/core/security/secure_token_storage.dart) is **never imported or called**.
- **Verified Behavior**:
  - Client-side mock login.
  - **Severe Security Violation**: User selects their own role from a dropdown.
  - No token persistence or network API call.
- **Dead Ends & Missing Screens**:
  - Missing Campaign / Assignment selection screen after login.
  - Missing offline session restore.

---

### Journey 3: Start New Household Survey
- **Expected**: Surveyor views assigned territory/households → selects household or chooses free-form → verifies respondent eligibility → starts survey.
- **Code Inspection**:
  - [home_screen.dart:127-146](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/home/presentation/home_screen.dart#L127-L146): Tapping `Start New Household Survey` executes `context.push('/consent')`.
  - [consent_screen.dart:14-22](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/consent/presentation/consent_screen.dart#L14-L22): Generates a new random UUID via `activeSurveyIdProvider`.
- **Verified Behavior**:
  - Directly opens `/consent`.
  - Completely bypasses any area, ward, or household assignment.
  - Fails User Answer 3 ("admin will assign areas, household or freely").
- **Dead Ends & Missing Screens**:
  - Missing assignment list / map screen.
  - Missing household metadata form.

---

### Journey 4: Decline Consent Flow
- **Expected**: Surveyor explains survey → citizen declines → decline event is recorded with non-PII timestamp/coordinates → surveyor given guidance → survey safely closed with no recording.
- **Code Inspection**:
  - [consent_screen.dart:134-137](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/consent/presentation/consent_screen.dart#L134-L137):
    ```dart
    onDecline: () {
      ref.read(consentGrantedProvider.notifier).setConsent(false);
      context.pop();
    }
    ```
- **Verified Behavior**:
  - Executes `context.pop()` back to `HomeScreen`.
  - Zero decline audit records are written to SQLite or server.
  - No reason for refusal (e.g. "not interested", "busy", "safety concerns") is recorded.
- **Dead Ends & Missing Screens**:
  - Missing decline confirmation and refusal tally log.

---

### Journey 5: Grant Consent Flow
- **Expected**: Citizen agrees → surveyor captures respondent contact number (per User Answer 1) → generates verifiable consent receipt/letter on-screen with reference code → sends to respondent manually → proceeds to interview.
- **Code Inspection**:
  - [consent_screen.dart:138-154](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/consent/presentation/consent_screen.dart#L138-L154):
    ```dart
    onAgree: () {
      ref.read(consentServiceProvider).recordConsent(
        ConsentRecord(
          consentId: const Uuid().v4(),
          surveyId: activeSurveyId,
          noticeVersion: ConsentNotice.currentVersion,
          language: lang,
          method: 'affirmative_tap',
          grantedAt: DateTime.now().toUtc(),
        ),
      );
      ref.read(consentGrantedProvider.notifier).setConsent(true);
      context.push('/checklist');
    }
    ```
- **Verified Behavior**:
  - Instantiates `ConsentRecord` and saves in in-memory map in `ConsentService`.
  - Navigates immediately to `/checklist`.
  - **No contact number captured**.
  - **No consent letter generated**.
  - **No reference code provided to citizen for later withdrawal**.
- **Dead Ends & Missing Screens**:
  - Missing Respondent Contact Input.
  - Missing Consent Letter / Receipt Screen.

---

### Journey 6: Pre-Check & Permission Denied Flow
- **Expected**: System requests mic & location permissions → if denied, displays clear explanation with button to open System Settings → blocks recording until granted.
- **Code Inspection**:
  - [checklist_screen.dart:68-234](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/recording/presentation/checklist_screen.dart#L68-L234): Runs `sensorService.runDiagnostics()`.
  - [sensor_service.dart:48-52](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/recording/domain/sensor_service.dart#L48-L52): Calls `Permission.microphone.request()`.
  - [location_service.dart:44-63](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/location/domain/location_service.dart#L44-L63): Calls `Geolocator.requestPermission()`.
- **Verified Behavior**:
  - If permissions are denied, the proceed button is disabled (`ElevatedButton(onPressed: isReady ? ... : null)`).
  - Displays failure reason in a yellow box.
  - **Flaw**: No "Open App Settings" button (`openAppSettings()`), leaving users stranded if permissions are set to "Never ask again".
  - **Flaw (Test Mock Fallback)**: In `kDebugMode` or desktop test, `LocationService` catches errors and injects fake coordinates (`lat: 18.5204, lng: 73.8567`) ([location_service.dart:98-104](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/location/domain/location_service.dart#L98-L104)).

---

### Journey 7: Mock GPS / Location Spoofing Detection
- **Expected**: Surveyor turns on mock location app → app silently tags fraud signal in evidence bundle for supervisor audit → prevents unverified submission without tipping off surveyor.
- **Code Inspection**:
  - [checklist_screen.dart:102-133](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/recording/presentation/checklist_screen.dart#L102-L133):
    ```dart
    if (report.isMockGpsDetected)
      Container(
        child: Text('FRAUD DETECTED: Mock GPS is enabled. Please disable mock locations in Developer Settings.'),
      )
    ```
- **Verified Behavior**:
  - **CRITICAL FAILURE**: The app displays a prominent red banner announcing **"FRAUD DETECTED: Mock GPS is enabled"** directly to the field surveyor!
  - Violates User Answer 5 ("surveyors should NOT see AI classifications and fraud flags, only supervisors").

---

### Journey 8: Interrupted Interview / Process Termination
- **Expected**: Incoming phone call or OS backgrounding occurs during 10-minute recording → recorder pauses or checkpoints draft → app process kill recovers audio and draft state on relaunch.
- **Code Inspection**:
  - [recording_screen.dart](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/recording/presentation/recording_screen.dart) does not implement `WidgetsBindingObserver`.
  - [recording_service.dart](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/recording/domain/recording_service.dart) does not listen to audio interruptions.
  - Database is in-memory (`SqliteSurveyDatabase.inMemory()`).
- **Verified Behavior**:
  - If the app is interrupted or killed, the ongoing recording is abandoned.
  - On restart, the app opens at `/login` or `/`, with zero draft recovery prompts.
- **Dead Ends & Missing Screens**:
  - Missing Draft Recovery prompt on startup.
  - Missing active draft persistence.

---

### Journey 9: Survey Submission & Enqueue
- **Expected**: Surveyor completes interview → reviews structured questions, demographics, and audio summary → taps Submit → survey saved to offline queue with `RECORDED` / `QUEUED` state → user receives confirmation.
- **Code Inspection**:
  - [recording_screen.dart:87-140](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/recording/presentation/recording_screen.dart#L87-L140): Tapping `Save & Enqueue Survey` inserts the item into database, updates state to `QueueState.queued`, triggers `syncPendingUploads()`, and immediately calls `context.go('/queue')`.
  - **Fake Data Injection**: If `_sessionResult == null`, it injects a fake SHA-256 (`'9f86d081...'`) and fake path (`'/data/.../$activeSurveyId.wav'`) ([lines 98-104](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/recording/presentation/recording_screen.dart#L98-L104)).
- **Verified Behavior**:
  - Abrupt jump to `/queue` without a review screen or completion confirmation dialog.
  - No structured questions or demographic tags recorded.
- **Dead Ends & Missing Screens**:
  - Missing Review & Submit Screen.
  - Missing Survey Completion / Success Dialog.

---

### Journey 10: Offline to Online Sync Transition
- **Expected**: App operates offline → collects multiple surveys → network connectivity restores → background sync daemon uploads audio bundles with retry backoff → updates queue to `UPLOADED` / `PROCESSED`.
- **Code Inspection**:
  - [sync_daemon_service.dart:53-64](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/queue/domain/sync_daemon_service.dart#L53-L64): Listens to `Connectivity().onConnectivityChanged`. Calls `syncPendingUploads()`.
  - [sync_daemon_service.dart:107-113](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/queue/domain/sync_daemon_service.dart#L107-L113): Posts to `_apiClient.uploadEvidenceBundle`.
  - [api_client.dart:55](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/core/network/api_client.dart#L55): Uploads to `/api/v1/surveys/upload`.
- **Verified Behavior**:
  - Connectivity listener works as intended.
  - State machine correctly transitions from `QUEUED` → `UPLOADING` → `UPLOADED` or `FAILED_RETRYABLE`.
  - **Flaw**: Because `databaseProvider` uses in-memory SQLite, all queue items vanish if the device shuts down before internet returns.

---

### Journey 11: View Evidence & Results
- **Expected**: Only supervisors inspect AI-generated classifications, civic topics, sentiment, and play back evidence audio clips.
- **Code Inspection**:
  - [router.dart:79-82](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/router.dart#L79-L82): Route `/evidence` is a standard shell tab for **all users**.
  - [evidence_results_screen.dart:594-616](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/evidence/presentation/evidence_results_screen.dart#L594-L616): Loads hardcoded demo segments (`Water Supply`, `Roads & Infrastructure`).
  - [evidence_results_screen.dart:69-78](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/evidence/presentation/evidence_results_screen.dart#L69-L78): `_playClip` simulates audio playback using a `Timer` rather than playing actual audio bytes via `just_audio`.
- **Verified Behavior**:
  - Surveyors have unrestricted access to AI classifications and confidence scores.
  - Screen does not load actual survey data (hardcoded to `recent-demo`).
- **Dead Ends & Missing Screens**:
  - Missing real dynamic audio clip playback.

---

### Journey 12: Supervisor Review & QA Correction
- **Expected**: Supervisor opens Review queue → reviews flagged surveys / low-confidence topics → opens correction modal → submits corrected topic with mandatory audit reason → audit trail logged and synced to server.
- **Code Inspection**:
  - [router.dart:39-44](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/router.dart#L39-L44): Guard restricts `/review` to `isSupervisorOrAdmin`.
  - [supervisor_review_screen.dart:76-180](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/review/presentation/supervisor_review_screen.dart#L76-L180): `_showCorrectionDialog` captures corrected topic and reason.
  - [supervisor_review_screen.dart:202-215](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/review/presentation/supervisor_review_screen.dart#L202-L215): Records `AuditEvent` into SQLite `audit_events` table.
- **Verified Behavior**:
  - Functional local QA correction flow.
  - **Flaw**: No network call is made to sync the correction or audit event to backend API (`/api/v1/oversight/correct`).

---

### Journey 13: Sign Out with Unsynced Surveys
- **Expected**: Surveyor attempts to log out → app detects pending offline surveys → blocks logout or requires strong confirmation → warns that unuploaded recordings may be lost.
- **Code Inspection**:
  - [settings_screen.dart:448-452](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/settings/presentation/settings_screen.dart#L448-L452):
    ```dart
    onPressed: () {
      ref.read(authProvider.notifier).logout();
      context.go('/login');
    }
    ```
  - [sync_daemon_service.dart:140-142](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/queue/domain/sync_daemon_service.dart#L140-L142): Defines `canSafelyLogout() { return state.pendingCount == 0; }` but it is **never invoked**.
- **Verified Behavior**:
  - User is immediately logged out and redirected to `/login`.
  - All unsynced surveys in the in-memory database are lost if the app terminates.
- **Dead Ends & Missing Screens**:
  - Missing Unsynced Data Logout Warning Dialog.

---

### Journey 14: Citizen Consent Withdrawal Request
- **Expected**: Citizen contacts surveyor/team with their reference code → surveyor enters code into Withdrawal flow → app records append-only withdrawal event → triggers local audio file shredding → notifies server.
- **Code Inspection**:
  - [settings_screen.dart:15-94](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/settings/presentation/settings_screen.dart#L15-L94): `_showWithdrawalDialog` provides a text field for `Survey Reference ID`.
  - [settings_screen.dart:79-89](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/settings/presentation/settings_screen.dart#L79-L89):
    ```dart
    onPressed: () {
      Navigator.pop(ctx);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Consent withdrawal recorded. Audio destruction queued.')),
      );
    }
    ```
- **Verified Behavior**:
  - **COMPLETE DUMMY NO-OP**: Does not read the text field. Does not call `ConsentService.withdrawConsent()`. Does not update the database state to `WITHDRAWN`. Does not delete the local audio file. Does not call any server endpoint.
- **Dead Ends & Missing Screens**:
  - Missing Dedicated Withdrawal Management Screen.
  - Missing Audio Shredder / Destruction Confirmation.

