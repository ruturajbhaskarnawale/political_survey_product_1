# Target Route Table & Navigation Rules

**Status**: Approved Specification (Stage 2)  
**Routing Framework**: `go_router: ^18.1.1` (StatefulShellRoute.indexedStack)  

---

## 1. Route Table Specification

| Route Path | Screen Class | Parameters / Query | Guards & Redirects | Role Access | Shell Branch | Transition Page | Back-Stack Rule |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `/splash` | `SplashScreen` | None | None (Initial location) | Public | None | `NoTransitionPage` | Root entry; cannot back. |
| `/onboarding` | `OnboardingScreen` | None | Redirect if onboarding completed | Public | None | `CustomTransitionPage` (Fade) | Cannot back to splash. Exits app on back. |
| `/login` | `LoginScreen` | `?redirectUrl=` | Redirect to `/home` if authenticated | Public | None | `CustomTransitionPage` (Fade) | Clears forward stack. Exits app on back. |
| `/lock` | `AppLockScreen` | None | Redirect to `/home` once unlocked | Authenticated | None | `CustomTransitionPage` (SlideUp) | Blocks all app navigation until PIN/Biometric pass. |
| `/campaign-select`| `CampaignSelectScreen`| None | Redirect to `/login` if unauth; redirect to `/home` if campaign already active | All Auth | None | `CustomTransitionPage` (SlideRight) | Back logs out or stays on campaign select. |
| `/maintenance` | `MaintenanceScreen` | `?reason=` | None | Public | None | `CustomTransitionPage` (Fade) | Trap screen; no back-stack. |
| `/home` | `HomeScreen` | None | AuthGuard, AppLockGuard | All Auth | Branch 0 (Index 0) | Shell Tab Transition | Primary tab root. Double-back within 2s exits app. |
| `/home/tasks` | `AssignedTasksScreen`| `?filter=` | AuthGuard | All Auth | Branch 0 (Index 0) | `CustomTransitionPage` (SlideRight) | Back returns to `/home`. |
| `/surveys` | `SurveysHubScreen` | `?tab=queue\|history` | AuthGuard | All Auth | Branch 1 (Index 1) | Shell Tab Transition | Tab root. Back switches to Branch 0 (`/home`). |
| `/surveys/:id` | `SurveyDetailScreen` | `:id` (UUID) | AuthGuard | All Auth | Branch 1 (Index 1) | `CustomTransitionPage` (SlideRight) | Back returns to `/surveys` preserving list scroll state. |
| `/review` | `SupervisorReviewScreen`| `?filter=pending` | AuthGuard, SupervisorGuard | Supervisor, Admin | Branch 2 (Index 2) | Shell Tab Transition | Tab root for supervisors. Back switches to `/home`. |
| `/review/:id` | `ReviewDetailScreen` | `:id` (Classification ID)| AuthGuard, SupervisorGuard | Supervisor, Admin | Branch 2 (Index 2) | `CustomTransitionPage` (SlideRight) | Back returns to `/review`. |
| `/profile` | `ProfileSettingsScreen`| None | AuthGuard | All Auth | Branch 3 (Index 3 / 2) | Shell Tab Transition | Tab root. Back switches to `/home`. |
| `/profile/practice`| `PracticeModeScreen` | None | AuthGuard | Surveyor | Branch 3 (Index 3) | `CustomTransitionPage` (SlideRight) | Back returns to `/profile`. |
| `/diagnostics` | `DiagnosticsScreen` | None | AuthGuard | All Auth | Branch 3 (Index 3) | `CustomTransitionPage` (SlideRight) | Back returns to `/profile`. |
| `/survey/new/assignment` | `AssignmentScreen` | `?mode=assigned\|free` | AuthGuard, RootNav | Surveyor | Fullscreen Root | `CustomTransitionPage` (SlideUp) | Back returns to `/home` with cancel confirmation. |
| `/survey/new/consent` | `ConsentNoticeScreen` | None | AuthGuard, DraftGuard | Surveyor | Fullscreen Root | `CustomTransitionPage` (SlideRight) | `PopScope`: Confirm abandon before popping. |
| `/survey/new/receipt` | `ConsentReceiptScreen` | None | AuthGuard, ConsentGuard | Surveyor | Fullscreen Root | `CustomTransitionPage` (SlideRight) | `PopScope`: Cannot proceed without capturing phone/share. |
| `/survey/new/precheck` | `PrecheckScreen` | None | AuthGuard, ReceiptGuard | Surveyor | Fullscreen Root | `CustomTransitionPage` (SlideRight) | Back returns to receipt. Rerun diagnostics on focus. |
| `/survey/new/questions`| `StructuredSurveyScreen`| None | AuthGuard, PrecheckGuard| Surveyor | Fullscreen Root | `CustomTransitionPage` (SlideRight) | `PopScope`: Saves answers as draft. |
| `/survey/new/record` | `RecordingScreen` | None | AuthGuard, QuestionsGuard| Surveyor | Fullscreen Root | `CustomTransitionPage` (SlideRight) | `PopScope`: Strict modal dialog before stopping/discarding. |
| `/survey/new/review` | `SurveyReviewScreen` | None | AuthGuard, HashGuard | Surveyor | Fullscreen Root | `CustomTransitionPage` (SlideRight) | Back allows re-recording audio or correcting answers. |
| `/survey/new/complete`| `CompletionModal` | `?surveyId=` | AuthGuard | Surveyor | Fullscreen Modal | `CustomTransitionPage` (Fade) | Back or Done navigates to `/surveys` (Queue tab). |

---

## 2. Back-Stack & PopScope Rules

1. **Active Survey Flow (`/survey/new/*`)**:
   - Every active step is wrapped in Flutter 3's `PopScope(canPop: false, onPopInvokedWithResult: ...)`.
   - Pressing system back or swipe gesture triggers `AbandonSurveyDialog`:
     - *"Do you want to discard this interview? All recorded audio and answers for this household will be lost."*
     - Options: `Discard Interview` (clears draft, cancels audio, pops to `/home`) or `Continue Survey`.
2. **Tab Navigation Stack**:
   - Implemented via `StatefulShellRoute.indexedStack`.
   - Each tab retains its own independent Navigator stack.
   - Pushing `/surveys/:id` pushes on the `Surveys` branch navigator; switching to `Home` and back to `Surveys` preserves the detail view without rebuilding or re-fetching.
3. **Hardware Back on Home Tab**:
   - When on `/home` at the root, pressing back shows a toast: *"Press back again to exit"*.
   - A second back press within 2 seconds closes the app (`SystemNavigator.pop()`).

---

## 3. Deep-Link Specifications

### Allowed Deep Links:
1. `fieldsurvey://app/surveys/:id`:
   - Opens `SurveyDetailScreen` for the specified survey ID if user is authenticated and authorized.
2. `fieldsurvey://app/review/:id`:
   - Opens `ReviewDetailScreen` if the authenticated user has `supervisor` or `admin` role.
   - If surveyor attempts access, deep-link guard redirects to `/home` with warning: *"Access Denied: Supervisor privileges required"*.
3. `fieldsurvey://app/tasks/:taskId`:
   - Opens assigned household task for in-field navigation.

### Blocked Deep Links:
- Direct links into middle of survey flow (`/survey/new/record`, `/survey/new/review`) are **strictly intercepted**.
- Guard evaluates active draft status: if no valid in-progress draft exists with valid consent, the user is redirected to `/home`.

