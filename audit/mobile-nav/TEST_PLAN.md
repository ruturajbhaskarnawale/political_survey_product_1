# Comprehensive Test Strategy & Verification Plan

**Status**: Approved Specification (Stage 2)  
**Target Coverage**: $\ge 85\%$ line coverage across `mobile/lib/`  
**Test Frameworks**: `flutter_test`, `integration_test`, `golden_toolkit`  

---

## 1. Test Architecture & Pyramids

```
                 / \
                /   \     Integration Tests (E2E Journeys, Offline-Online Sync)
               / ----\
              / Widget \   Widget Tests (Screen states, forms, PopScope, A11Y)
             /----------\
            / Router Tests\ Router Tests (All 8 redirect guards & role gates)
           /---------------\
          /    Unit Tests   \ Unit Tests (Queue state machine, SQLCipher, Crypto)
         /-------------------\
```

---

## 2. Router & Redirect Guard Tests (`test/router_guards_test.dart`)

Every redirect condition in the navigation hierarchy must have an automated test asserting the exact redirect target.

| Test Case | Initial Route | System / Auth State | Expected Redirect Target | Verification Assertion |
| :--- | :--- | :--- | :--- | :--- |
| `TC-ROUT-01` | `/home` | Unauthenticated (No token) | `/login` | `find.byType(LoginScreen)` is true. |
| `TC-ROUT-02` | `/login` | Authenticated Surveyor | `/home` | `find.byType(HomeScreen)` is true. |
| `TC-ROUT-03` | `/review` | Authenticated `surveyor` role | `/home` | `find.byType(SupervisorReviewScreen)` is false; redirects to `/home`. |
| `TC-ROUT-04` | `/review` | Authenticated `supervisor` role | `/review` | `find.byType(SupervisorReviewScreen)` is true. |
| `TC-ROUT-05` | `/home` | Inactive $>5\text{ min}$ (App Locked) | `/lock` | `find.byType(AppLockScreen)` is true. |
| `TC-ROUT-06` | `/home` | Session expired ($>72\text{ hours}$) | `/login?sessionExpired=true` | Shows session expired banner on Login screen. |
| `TC-ROUT-07` | `/survey/new/record` | Direct deep-link with no draft | `/home` | Intercepts unconsented record attempt; returns to `/home`. |
| `TC-ROUT-08` | Tab Switch | Switching Tab 0 -> Tab 1 -> Tab 0 | Preserves Tab 0 scroll position | Verifies `StatefulShellRoute` does not dispose child widgets. |

---

## 3. Widget & Screen State Tests (`test/screens/`)

Every screen must be tested across all handled states (Loading, Empty, Error, Offline, Denied):

1. **`SCR-SYS-02` App Lock Widget Test**:
   - Verify entering wrong PIN 5 times triggers lockout timer.
   - Verify entering valid PIN dispatches unlock event and pops lock screen.
2. **`SCR-FLOW-02` Consent Screen Neutrality Test**:
   - Measure rendered pixel dimensions of `Agree and Record` vs `Do Not Record`.
   - Assert visual weight equality: identical height ($\ge 54\text{dp}$), identical border widths, equal text contrast.
3. **`SCR-FLOW-03` Consent Receipt & Phone Test**:
   - Verify entering 9-digit number displays validation error.
   - Verify entering valid 10-digit Indian number enables share button.
   - Verify reference code matches pattern `^[A-Z]{3}-\d{4}-[A-Z]$`.
4. **`SCR-FLOW-06` PopScope Recording Screen Test**:
   - Pump `RecordingScreen`.
   - Simulate system back invocation (`didPop: false`).
   - Assert `AbandonSurveyDialog` is displayed.
   - Tap `Continue Survey` -> assert recording continues uninterrupted.
   - Tap `Discard Interview` -> assert temp audio file is shredded and routes to `/home`.
5. **`SCR-SURV-02` Role-Based Evidence Isolation Test**:
   - Pump `SurveyDetailScreen` with `UserRole.surveyor`.
   - Assert `find.text('Topic:')` is **nothing**.
   - Assert `find.byType(EvidencePlayerBar)` is **nothing**.
   - Pump with `UserRole.supervisor`.
   - Assert topic, sentiment, and audio player are rendered.

---

## 4. End-to-End Integration Tests (`integration_test/`)

1. **Complete Field Survey Journey (`integration_test/full_survey_flow_test.dart`)**:
   - Cold start -> Unlock app lock -> Tap Start Survey.
   - Select Household #402 -> Select Marathi -> Tap Agree and Record.
   - Enter respondent phone `9876543210` -> Tap Proceed to Pre-check.
   - Pass hardware diagnostics -> Enter Demographics (Age 26-40, Female).
   - Start voice recording -> Record 10s of audio -> Stop recording.
   - Verify genuine SHA-256 computed on disk.
   - Tap Confirm & Enqueue -> Verify item exists in SQLite queue with `QUEUED` state.
2. **Offline-Online Auto Sync Journey (`integration_test/offline_sync_test.dart`)**:
   - Disable network connectivity.
   - Complete 3 offline surveys -> Queue shows 3 Pending.
   - Simulate OS crash / app termination.
   - Relaunch app -> Verify all 3 surveys are restored from encrypted SQLite database.
   - Re-enable network connectivity.
   - Verify `SyncDaemonService` uploads all 3 bundles and transitions state to `UPLOADED`.

---

## 5. Golden Tests for Layout & Accessibility (`test/goldens/`)

Using `golden_toolkit`, capture and compare pixel renderings against baselines:
1. **Device Form Factors**:
   - Low-end Android: 360 x 640 dp.
   - Modern Phone: 393 x 852 dp.
   - Tablet: 800 x 1280 dp.
2. **Accessibility Configurations**:
   - Default text scale ($100\%$).
   - Maximum text scale ($200\%$).
   - Dark theme vs Light theme.
   - English, Hindi (हिन्दी), and Marathi (मराठी) typography rendering.

---

## 6. Low-End Device Performance & Memory Benchmarks

To guarantee smooth operation on 2GB RAM field devices (Android Go):
1. **Frame Rate Benchmark**:
   - Execute recording screen with live amplitude waveform.
   - Measure frame rendering times using `SchedulerBinding.instance.addTimingsCallback`.
   - Criteria: $\ge 95\%$ of frames must render in $<16.6\text{ms}$ ($60\text{ FPS}$).
2. **Memory Footprint Benchmark**:
   - Track native memory during a 10-minute audio interview.
   - Criteria: Total heap allocation must not exceed $120\text{ MB}$.
   - WAV streaming buffer must flush to disk every 1 second, preventing RAM accumulation.

