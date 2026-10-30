# Mobile Navigation Architecture & As-Is Graph Audit

**Audit Date**: 2026-10-29  
**Source Configuration**: `mobile/lib/app/router.dart`  
**Router Package**: `go_router: ^18.1.1`  
**Host Environment**: Windows 11 / Flutter 3.47.4  

---

## 1. Router Configuration Analysis

The mobile routing engine is declared in [router.dart:20-95](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/router.dart#L20-L95) using `GoRouter`.

### 1.1 Routes & Nesting Structure
The router registers two categories of routes:

```mermaid
flowchart TD
    RootNav["Root Navigator (_rootNavigatorKey)"]
    RootNav --> Login["/login (LoginScreen)"]
    RootNav --> Consent["/consent (ConsentScreen)"]
    RootNav --> Checklist["/checklist (ChecklistScreen)"]
    RootNav --> Record["/record (RecordingScreen)"]
    RootNav --> Shell["ShellRoute (_shellNavigatorKey)\n(AppScaffoldShell)"]

    Shell --> TabHome["/ (HomeScreen)"]
    Shell --> TabQueue["/queue (QueueScreen)"]
    Shell --> TabEvidence["/evidence (SurveyResultsViewScreen)"]
    Shell --> TabReview["/review (SupervisorReviewScreen)"]
    Shell --> TabSettings["/settings (SettingsScreen)"]
```

1. **Root Navigator Routes (`_rootNavigatorKey`)**:
   - `/login`: Fullscreen sign-in screen ([line 49](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/router.dart#L49)).
   - `/consent`: Fullscreen consent notice ([lines 51-55](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/router.dart#L51-L55)).
   - `/checklist`: Fullscreen pre-recording hardware checks ([lines 56-60](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/router.dart#L56-L60)).
   - `/record`: Fullscreen live audio recording ([lines 61-65](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/router.dart#L61-L65)).
2. **Persistent Shell Route (`_shellNavigatorKey`)**:
   - Uses a single `ShellRoute` ([lines 67-93](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/router.dart#L67-L93)) wrapping the bottom navigation bar (`AppScaffoldShell`).
   - Hosts tabs: `/` (Home), `/queue` (Queue), `/evidence` (Evidence), `/review` (Supervisor QA), `/settings` (Settings).

---

## 2. Shell Branches & Tab State Preservation

### 2.1 Critical Flaw: `ShellRoute` vs `StatefulShellRoute`
The implementation uses a standard `ShellRoute` ([line 67](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/router.dart#L67)).
- **Behavior**: In `GoRouter`, a standard `ShellRoute` destroys and completely disposes of child widgets on every tab switch!
- **User Impact**: When a user switches from `/queue` to `/settings` and back, the scroll position, cached form data, and local state are discarded and re-initialized.
- **Remediation Required**: Must be refactored to `StatefulShellRoute.indexedStack` with dedicated `StatefulShellBranch` definitions for each tab.

### 2.2 Tab Construction & Selected Index Logic
Tab destinations are constructed conditionally in [router.dart:160-194](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/router.dart#L160-L194):
- For `UserRole.surveyor`: 4 tabs `[Home, Queue, Evidence, Settings]`.
- For `UserRole.supervisor` or `admin`: 5 tabs `[Home, Queue, Evidence, Review, Settings]`.

**Tab Selection Index Mapping**:
In [router.dart:102-133](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/router.dart#L102-L133):
```dart
int _calculateSelectedIndex(BuildContext context, bool isSupervisor) {
  final location = GoRouterState.of(context).matchedLocation;
  if (location.startsWith('/queue')) return 1;
  if (location.startsWith('/evidence')) return 2;
  if (isSupervisor && location.startsWith('/review')) return 3;
  if (location.startsWith('/settings')) return isSupervisor ? 4 : 3;
  return 0;
}
```
**Index Mapping Hazard**:
If a surveyor somehow navigates to `/review`, `_calculateSelectedIndex` returns `0` (Home), causing the bottom navigation bar to highlight `Home` while rendering the review screen in the body.

---

## 3. Router Guards & Redirect Pipeline

The redirect hook is configured in [router.dart:26-47](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/router.dart#L26-L47):

```dart
redirect: (context, state) {
  final isAuthenticated = authState.isAuthenticated;
  final isLoggingIn = state.matchedLocation == '/login';

  if (!isAuthenticated) {
    return isLoggingIn ? null : '/login';
  }

  if (isLoggingIn) {
    return '/';
  }

  // Role guard for supervisor review queue
  if (state.matchedLocation == '/review') {
    final user = authState.user;
    if (user == null || !user.isSupervisorOrAdmin) {
      return '/';
    }
  }

  return null;
}
```

### Architectural Gaps in Guard Pipeline:
1. **Router Recreation Antipattern**:
   In [router.dart:20-23](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/router.dart#L20-L23):
   ```dart
   final routerProvider = Provider<GoRouter>((ref) {
     final authState = ref.watch(authProvider);
     return GoRouter(...)
   });
   ```
   Watching `authProvider` inside a simple `Provider<GoRouter>` creates an entirely new `GoRouter` instance and new Navigator keys whenever auth state changes. This resets the entire navigation history rather than utilizing `refreshListenable: GoRouterRefreshStream(...)`.
2. **Missing Consent Guard**:
   There is no redirect guard protecting `/checklist` or `/record` if consent has not been granted. Although `ChecklistScreen` and `RecordingScreen` contain internal widget-level checks (`if (!hasConsent) return ErrorScaffold;`), the router allows direct URL/deep-link navigation to these paths without redirecting back to `/consent`.
3. **Missing Session Expiry & App Lock Guards**:
   There are no guards for app lock state, pin verification, or session expiration.

---

## 4. Route Parameters & Placeholders

### 4.1 Hardcoded Placeholder Parameter in Router
In [router.dart:78-82](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/router.dart#L78-L82):
```dart
GoRoute(
  path: '/evidence',
  builder: (context, state) =>
      const SurveyResultsViewScreen(surveyId: 'recent-demo'),
),
```
- **Finding**: The route `/evidence` completely ignores survey identification and hardcodes `surveyId: 'recent-demo'`.
- **Impact**: It is impossible to view the evidence, transcript, or playback of any real survey recorded by the surveyor. Every click on the Evidence tab opens the same mock demo screen.
- **Target Specification**: Route must be defined as `/surveys/:id/evidence` with dynamic path parameters.

---

## 5. Back-Button, Predictive-Back & Navigation Stack Behavior

1. **No `PopScope` Protection in Active Survey**:
   Neither `/consent`, `/checklist`, nor `/record` implement Flutter 3.x `PopScope` (or deprecated `WillPopScope`).
   - If a surveyor accidentally swipes back (predictive back gesture on Android 14/15) or presses the system hardware back button during an active 8-minute interview on `/record`, **the screen immediately pops without warning**!
   - The microphone keeps recording or aborts, the audio file is left unhashed, and all collected interview state is abandoned!
2. **No Safe-Exit Confirmation**:
   No abandon confirmation dialog exists to warn the surveyor that leaving will discard the current interview draft.
3. **Decline Consent Navigation**:
   In [consent_screen.dart:134-137](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/consent/presentation/consent_screen.dart#L134-L137):
   ```dart
   onDecline: () {
     ref.read(consentGrantedProvider.notifier).setConsent(false);
     context.pop();
   }
   ```
   Tapping "Do Not Record" simply calls `context.pop()`, returning to whatever screen was behind it (or exiting app if opened via deep link). No confirmation, no decline record, and no reason capture.

---

## 6. Deep-Link & Process Kill Behavior

1. **Deep Links**:
   `GoRouter` is configured without explicit deep-link URL schema, universal links, or path regex sanitization. Any deep-link path attempting to open `/record` will bypass consent selection unless caught by widget checks.
2. **Process Kill Mid-Flow**:
   - The active survey state (`activeSurveyIdProvider`) is an in-memory `Uuid().v4()` stored in Riverpod ([consent_screen.dart:14-22](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/consent/presentation/consent_screen.dart#L14-L22)).
   - `ConsentService._activeConsents` is an in-memory `Map<String, ConsentRecord>` ([consent_service.dart:29](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/consent/domain/consent_service.dart#L29)).
   - Database is `SqliteSurveyDatabase.inMemory()` ([database_provider.dart:7](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/core/database/database_provider.dart#L7)).
   - **Outcome**: If the Android system kills the process mid-flow (low memory or backgrounded during interview), **100% of user progress, consent verification, and unsynced recordings are permanently destroyed**.

---

## 7. Transitions & Motion Design

All routes in `router.dart` use standard default `MaterialPageRoute` transitions.
- The custom motion tokens defined in [motion.dart](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/core/design/motion.dart) (`FieldMotion.fastDuration`, `FieldMotion.baseDuration`, `FieldCurves.emphasized`) are **never wired into `CustomTransitionPage`** in the router.
- Transitions between tabs and full-screen survey flows lack unified slide-up / shared-axis animations.

---

## 8. As-Is Navigation Graph

The current as-is navigation graph reconstructed directly from codebase wiring:

```mermaid
stateDiagram-v2
    [*] --> Startup: App Launch

    state "Startup Evaluation\n(router.dart:25)" as Startup {
        [*] --> CheckAuth
        CheckAuth --> LoginScreen: Unauthenticated
        CheckAuth --> HomeScreen: Authenticated
    }

    state "Fullscreen /login\n(login_screen.dart)" as LoginScreen {
        UserSelectsRole --> ClickSignIn: Mock 300ms delay
        ClickSignIn --> HomeScreen: context.go('/')
    }

    state "Shell Navigation Bar (_shellNavigatorKey)\n(AppScaffoldShell)" as Shell {
        state "Tab 0: HomeScreen\n(/)" as HomeScreen {
            StartSurveyCTA --> ConsentScreen: context.push('/consent')
            QueueCTA --> QueueScreen: context.push('/queue')
            EvidenceCTA --> EvidenceScreen: context.push('/evidence')
            SupervisorCTA --> ReviewScreen: context.push('/review')
        }

        state "Tab 1: QueueScreen\n(/queue)" as QueueScreen {
            NonInteractiveItems: Items displayed without onTap
            HomeAction: context.go('/')
        }

        state "Tab 2: EvidenceScreen\n(/evidence?id=recent-demo)" as EvidenceScreen {
            MockPlaybackTimer: Simulated play (Timer)
            AccessLogIcon --> AccessLogsSheet: showModalBottomSheet
        }

        state "Tab 3: SupervisorReviewScreen\n(/review [Supervisor only])" as ReviewScreen {
            ReviewButton --> CorrectionDialog: showDialog (F7)
            AuditIcon --> AuditTrailSheet: showModalBottomSheet
        }

        state "Tab 3/4: SettingsScreen\n(/settings)" as SettingsScreen {
            RoleSwitcherDropdown: In-memory switchRole()
            LiteModeSwitch: Toggle 2GB RAM profile
            LanguageDropdown: Changes app locale
            WithdrawalTile --> FakeWithdrawalDialog: showDialog (NO-OP)
            SignOutButton --> LoginScreen: logout() & context.go('/login')
        }
    }

    state "Survey Flow (Fullscreen _rootNavigatorKey)" as ActiveSurvey {
        state "ConsentScreen\n(/consent)" as ConsentScreen {
            TapDecline --> HomeScreen: context.pop() [No log]
            TapAgree --> ChecklistScreen: context.push('/checklist')
        }

        state "ChecklistScreen\n(/checklist)" as ChecklistScreen {
            MockGpsBanner: Leaks fraud flag to surveyor
            ProceedCTA --> RecordingScreen: context.push('/record')
        }

        state "RecordingScreen\n(/record)" as RecordingScreen {
            MicToggle: Start/Stop 16kHz WAV
            SaveCTA --> QueueScreen: context.go('/queue')
        }
    }

    note right of EvidenceScreen
        CRITICAL LEAK:
        Evidence tab is visible to Surveyors!
        Hardcodes surveyId='recent-demo'.
    end note

    note right of FakeWithdrawalDialog
        NO-OP DIALOG:
        Does not read survey ID,
        does not touch database or API.
    end note

    note right of ActiveSurvey
        NO BACK PROTECTION:
        System back gesture aborts
        survey with zero confirmation!
    end note
```

