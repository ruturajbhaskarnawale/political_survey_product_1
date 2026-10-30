# Mobile Architecture & Conformance Audit (Phase 0)

**Application**: Field Survey Engine (`field_survey_app`)  
**Directory**: `/mobile`  
**Host Environment**: Windows 11 / PowerShell  
**Audit Standard**: Product Specification, OWASP Mobile Top 10, India DPDP Act 2023 Rules 2025, Flutter Best Practices  
**Status**: Read-Only Audit (Phase 0)

---

## 1. Conformance Matrix

| Area | Requirement | Score | Evidence | Fix Recommendation |
| :--- | :--- | :---: | :--- | :--- |
| **Layering** | Feature-first folders; `presentation/`, `domain/`, `data/` layers per feature; no screens or business logic inside `app.dart` or `main.dart` | **FAIL** | [app.dart:1-432](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/app.dart#L1-L432) contains 432 lines bundling 5 screens, 4 state notifiers, data models (`PreRecordingChecklist`), and routing logic. `features/` folders are flat and lack domain/data separation. | Decompose `app.dart` into thin app entrypoint. Create feature modules (`auth`, `home`, `consent`, `recording`, `queue`, `evidence`, `review`, `settings`) each with `presentation/`, `domain/`, and `data/` subdirectories. Ensure domain code has zero Flutter imports. |
| **State & DI** | Single state-management approach (Riverpod); providers composed in one place; repositories behind interfaces; overridable in tests | **PARTIAL** | Riverpod is used (`flutter_riverpod: ^3.4.3`), but providers are defined inline inside [app.dart:28-55](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/app.dart#L28-L55). Database provider defaults to `InMemorySurveyDatabase` in release code. | Centralize providers per feature (`providers.dart`); place repositories behind interfaces; configure dependency injection to default to persistent Drift database, reserving in-memory solely for tests. |
| **Navigation** | All screens registered; auth and role guards; redirects for unauthenticated users; deep links safe; no raw `Navigator` calls mixed in | **FAIL** | [app.dart:58-84](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/app.dart#L58-L84) registers only 5 routes (`/`, `/consent`, `/checklist`, `/record`, `/queue`). `SurveyResultsViewScreen` and `SupervisorReviewScreen` are completely unregistered. Zero auth or role guards. [app.dart:220](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/app.dart#L220) uses unhandled `context.pop()`. | Restructure routing with `GoRouter` shell route for persistent `NavigationBar`. Register all screens. Implement `redirect` hook checking auth tokens and role permissions (`surveyor` vs `supervisor`). |
| **Auth & Roles** | Login, token refresh, secure storage, roles (`surveyor`, `supervisor`, `analyst`, `admin`) enforced in routes and in data access | **FAIL** | [secure_token_storage.dart:1-36](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/core/security/secure_token_storage.dart#L1-L36) wraps `FlutterSecureStorage`, but no Login screen, auth state notifier, or role checks exist. Surveyor identity is hardcoded: `surveyorId: 'user-surveyor-1'` [app.dart:321-322](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/app.dart#L321-L322). | Implement `AuthService`, Login screen with form validation, JWT token storage, token refresh interceptor in Dio, and role-based route gating. |
| **Consent (F2)** | Notice versions, language, timestamp, method stored; recorder blocked without it; withdrawal path exists; consent persisted locally and uploaded | **PARTIAL** | [consent_notices.dart:1-56](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/consent/consent_notices.dart#L1-L56) defines multilingual notices and versions. But `RecordingScreen` [app.dart:305-309](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/app.dart#L305-L309) does not enforce consent in its recording service. Buttons have unequal visual weights [app.dart:202-222](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/app.dart#L202-L222). No withdrawal UI. | Enforce consent check inside `RecordingService.startRecording()` (fail closed). Redesign consent screen with equal-weight buttons (`Agree` vs `Decline`). Add withdrawal workflow in settings/queue. |
| **Recording (F6)** | Real recorder, permission handling, interruption handling, duration cap, real SHA-256 of saved file, file in app sandbox | **FAIL** | [app.dart:294-406](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/app.dart#L294-L406): Recording is a dummy boolean `_isRecording`. Timer is frozen `final int _secondsElapsed = 0`. Audio SHA-256 is fake literal string `e3b0c44...` [app.dart:315](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/app.dart#L315). File path is hardcoded dummy string [app.dart:324](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/app.dart#L324). `record` package is unused. | Implement `RecordingService` using `record: ^7.1.2`. Save audio to sandboxed app directory (`path_provider`). Compute real SHA-256 using `crypto`. Add active timer ticker, waveform visualizer, 10-minute cap, and interruption handling. |
| **Location (F6)** | Real fixes with accuracy and timestamps; mock-location flag; behaviour when GPS is off or permission denied | **FAIL** | `geolocator: ^14.0.1` is declared in `pubspec.yaml` but **never imported or called**. [app.dart:332](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/app.dart#L332) hardcodes `gpsSamplesJson: '[]'`. [app.dart:19](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/app.dart#L19) hardcodes location check to `true`. | Implement `LocationService` wrapping `geolocator`. Capture periodic position samples (lat, lng, altitude, accuracy, timestamp, `isMocked`). Block or flag when mock location detected or GPS disabled. |
| **Offline Queue (F5)** | Persistent encrypted database (Drift with SQLCipher or equivalent); persisted state machine; idempotency key; backoff; survives app kill; logout guard | **PARTIAL** | State machine logic in [queue_models.dart:1-119](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/queue/queue_models.dart#L1-L119) is verified by tests. However, [app.dart:29-31](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/app.dart#L29-L31) injects `InMemorySurveyDatabase` which is wiped on app restart. Drift is declared but unimplemented. | Implement `DriftSurveyDatabase` backed by SQLite. Wire background upload daemon with exponential backoff and connectivity monitoring (`connectivity_plus`). Add logout guard blocking sign-out while uploads are pending. |
| **Networking** | Typed API client, auth interceptor, retry policy, timeouts, error mapping, upload with hash verification, environment per flavor | **PARTIAL** | `ApiClient` [api_client.dart:1-34](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/core/network/api_client.dart#L1-L34) configures timeouts and flavor baseUrl. However, auth interceptor, retry interceptor with backoff, and typed error mapping are missing. | Add Dio interceptors: `AuthInterceptor` (attaching Bearer token), `RetryInterceptor` (exponential backoff on network dropouts), and `ErrorInterceptor` (mapping HTTP errors to domain exceptions). |
| **Evidence & Results (F1, F3)** | Segment timestamps, signed clip playback, relevance, sentiment and topic shown separately, access logging | **PARTIAL** | [survey_results_view.dart:1-157](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/surveys/survey_results_view.dart#L1-L157) separates relevance, sentiment, and topic with timestamps. However, it is unwired from `GoRouter`, and playback is simulated via SnackBar rather than `just_audio`. | Wire `SurveyResultsViewScreen` into router. Use `just_audio` for signed audio clip playback. Call backend clip-access logging endpoint when playback commences. |
| **Review (F7)** | Supervisor queue, correction dialogue with reason, audit event written | **PARTIAL** | [supervisor_review_screen.dart:1-178](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/surveys/supervisor_review_screen.dart#L1-L178) includes review cards, fraud indicators, and mandatory reason dialogues. Unwired from router. Network audit sync uncalled. | Wire into router under supervisor role guard. Connect `onCorrect` to backend audit API endpoint (`/api/v1/oversight/correct`). |
| **Localisation** | ARB files for English, Hindi, and Marathi; no hard-coded strings; text expansion and Devanagari line height tested | **FAIL** | No `.arb` files or `flutter_localizations` configured. Hardcoded English strings across [app.dart](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/app.dart). Text wrapping bug visible: **"Englis\nh"** in screenshot. | Generate ARB files (`app_en.arb`, `app_hi.arb`, `app_mr.arb`). Replace all hardcoded strings with `AppLocalizations.of(context)`. Test Devanagari line heights and 200% font scale. |
| **Accessibility** | Semantics labels, 200% font scaling, 48 dp touch targets, contrast, TalkBack pass | **FAIL** | Zero `Semantics` widgets in `lib/`. Language segmented button wraps awkwardly at 100% scale. Contrast of chips and TalkBack pass are **unverified**. | Wrap interactive controls in `Semantics`. Set touch targets to $\ge 48\text{ dp}$ (56 dp for primary actions). Verify 200% font scale and high-contrast color mode. |
| **Quality** | Lints enabled, analysis clean, unit, widget, golden and integration tests, CI | **PARTIAL** | `flutter analyze` passes (0 issues). `flutter test` passes 8 tests. Missing: golden tests, integration tests, and CI workflow for mobile. | Add golden tests for light/dark/3 languages/200% font scale. Add integration test for offline capture and sync. Add GitHub Actions mobile CI workflow. |
| **Release** | Flavors (`dev`, `staging`, `prod`), app signing plan, debug banner off, crash reporting with PII scrubbing | **PARTIAL** | `FlavorConfig` and entrypoints (`main.dart`, `main_staging.dart`, `main_prod.dart`) exist. However, `debugShowCheckedModeBanner: false` is not set [app.dart:94-98](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/app.dart#L94-L98). No crash reporting or signing configs. | Set `debugShowCheckedModeBanner: false`. Configure Android release signing keys in `android/app/build.gradle`. Add crash reporting wrapper with PII sanitization. |
| **Privacy** | No transcripts, coordinates, or audio paths in logs; screenshot & recent-apps protection for sensitive screens | **FAIL** | No structured logging abstraction exists. No `FLAG_SECURE` or privacy overlay implemented for sensitive interview screens. | Implement `AppLogger` with automatic redaction of PII (GPS coordinates, audio file paths, transcript tokens). Add recent-apps protection flag on recording/consent screens. |

---

## 2. Top Ten Structural Risks

1. **Silent Data Loss on App Termination (Critical)**:  
   `databaseProvider` defaults to `InMemorySurveyDatabase` ([app.dart:29-31](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/app.dart#L29-L31)). Any offline surveys collected in rural areas will be completely lost if the OS terminates the app or battery runs out.
2. **Fabricated Evidence in Release Code (Critical)**:  
   `RecordingScreen` injects a hardcoded fake SHA-256 hash (`e3b0c44...`) and empty GPS coordinates (`'[]'`) into survey queue items ([app.dart:315, 332](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/app.dart#L315-L332)). This violates product evidence integrity rules and DPDP audit trail mandates.
3. **Unprotected Recording Bypass (Critical Legal/DPDP Risk)**:  
   Consent is only checked in the UI navigation layer (`ChecklistScreen`), not in the recording controller/service. Deep linking or direct navigation to `/record` allows recording without valid consent.
4. **Frozen Timer & Mock Recorder in Release Paths (High)**:  
   `_secondsElapsed` is a constant integer `0` with no ticker; the recorder does not invoke device audio hardware, making field interviews completely non-functional.
5. **Orphaned Production Screens (High)**:  
   Both `SurveyResultsViewScreen` (evidence clip playback) and `SupervisorReviewScreen` (QA corrections) exist as isolated files but are unregistered in `GoRouter`, rendering core value propositions unreachable to users.
6. **Monolithic `app.dart` Architecture (Medium)**:  
   432 lines combining 5 screens, routing, models, and providers in a single file makes the app brittle, difficult to test, and violates layering standards.
7. **Unused Heavy Native Dependencies (Medium)**:  
   `record`, `just_audio`, `geolocator`, `permission_handler`, `connectivity_plus`, and `drift` are declared in `pubspec.yaml` (increasing app bundle size) but are unused in the active execution path.
8. **Nudge Bias in Consent UX (Medium DPDP Risk)**:  
   Agree is rendered as a prominent green `ElevatedButton` while Decline is an unpainted `OutlinedButton`, violating DPDP neutrality rules requiring equal visual prominence.
9. **Devanagari & High-Density UI Layout Failures (Medium UX Risk)**:  
   Language segmented button text clips and wraps ("Englis\nh") at standard 100% scale. At 200% accessibility scaling, the UI overflows severely.
10. **Absence of Authentication & Role Gating (High Security Risk)**:  
    The app runs without a login barrier or JWT token validation, hardcoding surveyor and tenant identities. Supervisors and surveyors share identical unrestricted paths.

---

## 3. Package Dependencies Audit

### Active vs. Unused Dependencies

| Package | Declared Version | Status in `lib/` | Action Required |
| :--- | :--- | :---: | :--- |
| `flutter_riverpod` | `^3.4.3` | **Used** | Retain; refactor providers into feature domains. |
| `go_router` | `^18.1.1` | **Used** | Retain; add shell route, redirects, and missing screens. |
| `flutter_secure_storage` | `^11.2.0` | **Used** | Retain; wire into auth interceptor. |
| `dio` | `^5.11.1` | **Used** | Retain; add retry, auth, and error interceptors. |
| `uuid` | `^4.6.0` | **Used** | Retain; use for client idempotency keys. |
| `record` | `^7.1.2` | **UNUSED** | **Wire in Phase 2**: Implement real audio capture and amplitude stream. |
| `just_audio` | `^0.10.6` | **UNUSED** | **Wire in Phase 4**: Replace mock clip player in `SurveyResultsViewScreen`. |
| `geolocator` | `^14.0.1` | **UNUSED** | **Wire in Phase 2**: Implement live GPS fixes and mock location detection. |
| `permission_handler` | `^13.0.2` | **UNUSED** | **Wire in Phase 2**: Replace hardcoded booleans in pre-check screen. |
| `connectivity_plus` | `^7.3.2` | **UNUSED** | **Wire in Phase 2**: Drive connectivity badge and offline sync daemon. |
| `drift` | `^2.35.3` | **UNUSED** | **Wire in Phase 1**: Replace `InMemorySurveyDatabase` with SQLite storage. |
| `sqlite3_flutter_libs` | `^0.6.0+eol` | **UNUSED** | **Wire in Phase 1**: Native SQLite runtime backing Drift. |
| `crypto` | `^3.0.8` | **UNUSED** | **Wire in Phase 2**: Compute real SHA-256 audio hashes. |
| `intl` | `^0.20.3` | **Minimal** | **Wire in Phase 1**: Hook up ARB multilingual localization. |
| `cupertino_icons` | `^1.0.8` | **Minimal** | Keep for standard fallback icons. |

---

## 4. Static Analysis, Quality & Build Verification

- **`flutter analyze` Result**:
  ```
  Analyzing mobile...
  No issues found! (ran in 55.9s)
  ```
  *(Status: Verified on Windows host)*
- **`flutter test` Result**:
  ```
  00:02 +8: All tests passed!
  ```
  *(Status: Verified - 8 unit/widget tests passing)*
- **Files Exceeding 300 Lines**:
  - `mobile/lib/app/app.dart`: **432 lines** (Action: Decompose in Phase 1).
- **Dead Code**:
  - `mobile/lib/features/surveys/supervisor_review_screen.dart` (178 lines - unreachable)
  - `mobile/lib/features/surveys/survey_results_view.dart` (157 lines - unreachable)
- **Platform Targets Detected**:
  - `Windows (desktop)`: Available & tested
  - `Chrome (web)` & `Edge (web)`: Available
  - `Android`: Project files configured; device build unverified (no connected emulator/device).

