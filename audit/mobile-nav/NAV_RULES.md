# Mobile Navigation Rules & Guard Hierarchy

**Status**: Approved Specification (Stage 2)  
**Router Engine**: `go_router: ^18.1.1`  

---

## 1. Redirect Guard Execution Order

When navigation evaluates a route transition, guards must execute in a strictly prioritized sequential waterfall. A higher-priority condition intercepts immediately and aborts lower checks.

```mermaid
flowchart TD
    Req[Navigation Request] --> G1{1. Maintenance Mode?}
    G1 -- Yes --> R_Maint[/maintenance]
    G1 -- No --> G2{2. First Launch?}
    G2 -- Yes --> R_Onboard[/onboarding]
    G2 -- No --> G3{3. Authenticated?}
    G3 -- No --> R_Login[/login]
    G3 -- Yes --> G4{4. Session Expired (>72h)?}
    G4 -- Yes --> R_Reauth[/login?sessionExpired=true]
    G4 -- No --> G5{5. App Locked (>5m Idle)?}
    G5 -- Yes --> R_Lock[/lock]
    G5 -- No --> G6{6. Active Campaign Selected?}
    G6 -- No --> R_Camp[/campaign-select]
    G6 -- Yes --> G7{7. Role Authorized for Route?}
    G7 -- No --> R_Home[/home?error=denied]
    G7 -- Yes --> G8{8. Survey Flow State Valid?}
    G8 -- Invalid Draft --> R_Home2[/home]
    G8 -- Valid --> Pass[Allow Route Transition]
```

### Guard Specifications:
1. **Maintenance & Forced-Update Guard**:
   - Condition: App version `< minimum_supported_version` or server returns maintenance flag.
   - Redirect: `/maintenance`.
2. **Onboarding Guard**:
   - Condition: Local preference `has_completed_onboarding == false`.
   - Redirect: `/onboarding` (only on cold launch before login).
3. **Authentication Guard**:
   - Condition: User token absent in `SecureTokenStorage`.
   - Redirect: `/login`.
4. **Session Expiry Guard (72-Hour Rule)**:
   - Condition: Current time `> last_online_auth + 72 hours`.
   - Redirect: `/login?sessionExpired=true`. Unsynced queue items in persistent SQLite are preserved.
5. **App Lock Guard (5-Minute Idle Rule)**:
   - Condition: `is_app_locked == true` (triggered after 5 minutes of background inactivity).
   - Redirect: `/lock`.
6. **Campaign Assignment Guard**:
   - Condition: User is authenticated but `active_campaign_id == null`.
   - Redirect: `/campaign-select`.
7. **Role-Based Access Control (RBAC) Guard**:
   - Condition: Attempting to access `/review` or `/review/:id` when `user.role != supervisor && user.role != admin`.
   - Redirect: `/home`.
8. **Survey Flow Guard**:
   - Condition: Direct deep-link navigation to `/survey/new/record` or `/survey/new/review` without an active in-progress survey draft containing affirmative consent.
   - Redirect: `/home`.

---

## 2. Safe-Exit & Abandon Confirmation Behavior

### 2.1 PopScope Protection Rule
Every screen inside the `/survey/new/*` flow must wrap its scaffold in Flutter's `PopScope`:

```dart
PopScope(
  canPop: false,
  onPopInvokedWithResult: (didPop, result) async {
    if (didPop) return;
    final shouldAbandon = await showDialog<bool>(
      context: context,
      builder: (ctx) => const AbandonSurveyDialog(),
    );
    if (shouldAbandon == true && context.mounted) {
      ref.read(activeSurveyProvider.notifier).cancelActiveSurvey();
      context.go('/home');
    }
  },
  child: Scaffold(...),
)
```

### 2.2 Abandon Confirmation Copy
- **Dialog Title**: *"Discard Survey Interview?"*
- **Dialog Body**:  
  *"You are currently conducting an active survey interview for House #402. If you discard now, all recorded audio and answers will be permanently deleted and cannot be recovered."*
- **Buttons**:
  - `Continue Survey` (Primary action, cancels dialog, stays on screen).
  - `Discard Interview` (Destructive action, red outline, shreds temporary audio file, cancels draft, routes to `/home`).

---

## 3. Draft Auto-Save & Crash Resume Protocol

1. **Continuous Checkpointing**:
   - In `/survey/new/questions`, every demographic selection or question answer immediately saves to the persistent SQLite table `active_drafts`.
   - In `/survey/new/record`, audio is recorded directly to sandboxed disk storage (`$surveyId.wav`).
2. **Process Kill Recovery**:
   - When the app is launched or restarted, `SplashScreen` queries `active_drafts`.
   - If an unsubmitted survey exists, `HomeScreen` presents a prominent top card:
     - *"Interrupted Survey Detected: Household #402 was interrupted at 14:22. Tap to Resume or Discard."*
   - Tapping "Resume" re-hydrates `activeSurveyProvider` and routes directly to the interrupted step.

---

## 4. Sign-Out Guard for Unsynced Items

When the user taps "Sign Out" in `/profile`:
1. Check `syncDaemonProvider.pendingCount`.
2. If `pendingCount == 0`:
   - Safely clear session tokens in `SecureTokenStorage`.
   - Route to `/login`.
3. If `pendingCount > 0`:
   - Intercept logout and display blocking modal dialog:
     - **Title**: *"Unsynced Surveys in Queue"*
     - **Body**: *"You have {pendingCount} completed surveys waiting to upload to the server. If you sign out now, these records will remain encrypted on this phone but will not be uploaded until you sign back in."*
     - **Actions**:
       - `Sync Now` (Triggers immediate background upload daemon; closes dialog).
       - `Sign Out Anyway` (Requires user to type their PIN; signs out while leaving encrypted DB intact on disk).
       - `Cancel` (Dismisses dialog, stays in app).

---

## 5. Tab State Preservation (StatefulShellRoute)

The router is refactored from `ShellRoute` to `StatefulShellRoute.indexedStack`.

### Implementation Rules:
1. Each branch has its own `GlobalKey<NavigatorState>()`.
2. Tab destinations maintain their scroll offsets, text controllers, and internal widget trees when switching tabs.
3. Tapping the currently active tab a second time pops that tab's navigator back to its root (`/surveys/:id` -> `/surveys`).
4. Role changes rebuild the shell destinations array while safely resetting the active index to 0 (`/home`) to prevent index out-of-range exceptions.

---

## 6. Android Predictive Back & Gesture Navigation

1. **Android 14+ Predictive Back**:
   - The app enables `android:enableOnBackInvokedCallback="true"` in `AndroidManifest.xml`.
   - Custom back animations reflect the predictive back swipe without premature screen dismissal.
2. **Double-Back on Home**:
   - Root tab (`/home`) intercepts back gestures with a timestamp check:
     - If `DateTime.now().difference(_lastBackPress) < Duration(seconds: 2)`: Exits app via `SystemNavigator.pop()`.
     - Otherwise: Shows floating `SnackBar` ("Press back again to exit") and updates `_lastBackPress`.

