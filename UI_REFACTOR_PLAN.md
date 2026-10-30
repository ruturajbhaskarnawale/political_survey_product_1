# Mobile UI/UX Refactor & Modernization Plan (`UI_REFACTOR_PLAN.md`)

**Application**: Field Survey Engine (`field_survey_app`)  
**Target Codebase Location**: `mobile/`  
**Target Framework**: Flutter (Dart, Material 3, Riverpod, GoRouter, Drift SQLite)  
**Governing Design Specification**: `design.md`  

---

## A. Executive Summary

The Field Survey Engine is an offline-first mobile application built for high-volume, door-to-door civic, electoral, and demographic surveys. Field surveyors operate under challenging conditions: harsh direct sunlight, physical fatigue, intermittent 2G/3G/4G connectivity, and tight time constraints per household.

### The Problem
The current application features a dense, dark-green dashboard interface (`#0B1412` canvas) that:
1. Causes severe sun-glare vulnerability and visual fatigue outdoors.
2. Clutters the visual hierarchy with redundant progress indicators (e.g. dual circular gauge and linear progress bar in the same card).
3. Provides equal visual competition between mutually exclusive actions ("Start New Household Survey" vs. "View Offline Queue Status").
4. Implements an unrefined bottom navigation bar with a heavy dark teal pill that visually drowns inactive destinations.
5. Employs raw, un-themed Flutter controls on secondary screens (e.g., standard Material text fields and hardcoded raw colors on Login, Checklist, and Queue screens).

### The Solution
This refactoring plan provides an orderly, risk-free roadmap to migrate the entire application to the **Modern Minimal Light Design System** defined in `design.md`. The target experience introduces:
- A warm off-white canvas (`#F6F5F0`) paired with crisp white cards (`#FFFFFF`) with 1 px borders (`#E5E4DD`) for daylight readability.
- An authoritative deep forest-green hero accent (`#164D40`) for primary actions and active navigation.
- Restrained muted-gold highlights (`#D9B45B`) for progress emphasis.
- High-contrast charcoal typography (`#252B28`) with full Devanagari line-height protection (Hindi, Marathi).
- A refined, airy bottom navigation bar with clean line icons and minimal active indicators.
- 100% preservation of backend contracts, SQLite persistence, DPDP consent neutrality, hardware sensors, and background sync logic.

---

## B. Existing-Screen Inventory

| # | Screen Name | Route | File Path | Key User Role | Screen Purpose |
|---|---|---|---|---|---|
| 1 | **Login Screen** | `/login` | `mobile/lib/features/auth/presentation/login_screen.dart` | All Users | Role-based authentication (Surveyor, Supervisor, Analyst, Admin) and session establishment. |
| 2 | **Home Dashboard** | `/` | `mobile/lib/features/home/presentation/home_screen.dart` | Surveyor / Supervisor | Operational center: quota tracking, language selection, new survey launch, sync status. |
| 3 | **Consent Notice** | `/consent` | `mobile/lib/features/consent/presentation/consent_screen.dart` | Citizen / Surveyor | DPDP Act 2023 statutory consent notice and strictly neutral affirmative choice. |
| 4 | **Pre-Recording Checklist** | `/checklist` | `mobile/lib/features/recording/presentation/checklist_screen.dart` | Surveyor | Automated hardware diagnostics (mic, GPS accuracy, battery, storage, mock GPS anti-fraud). |
| 5 | **Interview Recording** | `/record` | `mobile/lib/features/recording/presentation/recording_screen.dart` | Surveyor | Live interview audio capture, real-time waveform, SHA-256 evidence hashing, and local queueing. |
| 6 | **Offline Sync Queue** | `/queue` | `mobile/lib/features/queue/presentation/queue_screen.dart` | Surveyor / Supervisor | Local survey queue inspection, retryable failures, upload progress, and offline synchronization. |
| 7 | **Survey Evidence View** | `/evidence` | `mobile/lib/features/evidence/presentation/evidence_results_screen.dart` | Surveyor / Supervisor | AI-classified evidence segments, audio playback, sentiment/relevance tags, access audit logging. |
| 8 | **Supervisor Review** | `/review` | `mobile/lib/features/review/presentation/supervisor_review_screen.dart` | Supervisor / Admin | Low-confidence classification QA, fraud risk review, corrections with mandatory audit reasons. |
| 9 | **Settings & Privacy** | `/settings` | `mobile/lib/features/settings/presentation/settings_screen.dart` | All Users | Profile display, Lite Mode toggle, interface language, role switcher, DPDP consent withdrawal. |
| 10 | **App Shell & Nav** | Shell | `mobile/lib/app/router.dart` | All Users | Persistent bottom navigation bar, safe-area management, and role-guarded tab visibility. |

---

## C. Proposed Design Architecture

```
mobile/lib/core/design/
├── tokens.dart                  # Canonical colors, spacing, radii, touch targets, elevation
├── theme.dart                   # Material 3 light theme definition & FieldSemanticColors extension
├── motion.dart                  # Duration & curve tokens (fast, base, slow)
├── lite_mode_provider.dart      # Performance budget & low-power device optimization
└── components/
    ├── app_scaffold.dart        # Screen wrapper with safe area & status bar handling
    ├── field_app_bar.dart       # Modern light app bar with integrated ConnectivityBadge
    ├── field_bottom_nav.dart    # Minimal line-art bottom navigation bar
    ├── field_buttons.dart       # Primary, secondary, text, and destructive button styles
    ├── field_text_field.dart    # Standardized form input with floating label & validation
    ├── field_card.dart          # White surface card with 1px border and soft elevation
    ├── daily_quota_card.dart    # Clean single-gauge daily progress component
    ├── language_selector.dart   # Anti-wrap horizontal pill selector (EN, HI, MR)
    ├── connectivity_badge.dart  # Dual icon + text connection indicator (Rule 6 compliant)
    ├── consent_buttons.dart     # Strictly equal visual weight outlined choice buttons (DPDP Rule 7)
    ├── waveform_view.dart       # Live 32-bar visualizer with Lite Mode static fallback
    └── status_badges.dart       # Semantic pills for queued, uploaded, failed, and fraud risk states
```

---

## D. Current-to-Target Mapping

### Screen 1: Login (`/login`)
- **Current Implementation**: `mobile/lib/features/auth/presentation/login_screen.dart`
- **Main UX Problems**:
  - Raw un-themed `OutlineInputBorder` and hardcoded `Colors.teal`.
  - Heavy, dark system feel with no connection to the warm off-white brand identity.
  - Dropdown role menu uses default Material styling without rounded corners.
- **Proposed Visual Structure**:
  - Centered card on warm off-white canvas (`#F6F5F0`).
  - Shield logo in forest green (`#164D40`) with modern title typography (`#252B28`).
  - White surface card (`#FFFFFF`) with 16 dp padding and 1 px `#E5E4DD` border.
  - Standardized `FieldTextField` controls with soft grey labels and `#164D40` focus ring.
  - Full-width `FieldPrimaryButton` (54 dp height, `#164D40` fill, white text).
- **Required Components**: `FieldTextField`, `FieldDropdown`, `FieldPrimaryButton`.
- **Dependencies & Risks**: Auth state riverpod notifier (`authProvider`); must preserve role switching and auto-redirect.
- **Acceptance Criteria**: Form validates email and password; shows error in soft red banner; redirects to `/` on success.

---

### Screen 2: Field Home Dashboard (`/`)
- **Current Implementation**: `mobile/lib/features/home/presentation/home_screen.dart`
- **Main UX Problems**:
  - Dark green canvas (`#0B1412`) creates unbearable screen reflection in daylight.
  - `ProgressRing` renders both a circular gauge and a linear bar for the same number.
  - "Start New Household Survey" (cyan) and "View Offline Queue Status" (outlined) compete aggressively.
  - Bottom navigation bar has an oversized dark green pill indicator.
- **Proposed Visual Structure**:
  - Warm canvas (`#F6F5F0`) with crisp white card containers (`#FFFFFF`).
  - Top Ambient Header displaying user avatar, name, tenant, and ward tag.
  - Anti-wrap horizontal language pills (English, हिन्दी, मराठी).
  - Clean `DailyQuotaHeroCard` with single circular progress ring (`72%`, `18 of 25 completed`).
  - Unmistakable dominant primary action: `FieldPrimaryButton` (56 dp) → "Start New Household Survey".
  - Subordinate secondary action: `FieldSecondaryButton` (48 dp) → "View Offline Queue Status".
  - 2-column quick metric tiles (`0 Pending` and `18 Ready`).
  - Background Sync Card with cloud state and compact "Sync Now" trigger.
  - Conditional Supervisor QA Queue banner for supervisors.
- **Required Components**: `DailyQuotaHeroCard`, `LanguagePillSelector`, `FieldPrimaryButton`, `FieldSecondaryButton`, `FieldMetricTile`, `ConnectivityBadge`.
- **Dependencies & Risks**: Riverpod providers (`authProvider`, `syncDaemonProvider`, `selectedLanguageProvider`).
- **Acceptance Criteria**: 60 FPS scrolling; single progress gauge; passes 200% font scale tests without overflow.

---

### Screen 3: DPDP Consent Notice (`/consent`)
- **Current Implementation**: `mobile/lib/features/consent/presentation/consent_screen.dart`
- **Main UX Problems**:
  - Heavy blue tint (`Colors.blue.shade50.withAlpha(80)`) clashing with dark theme.
  - Text requires extensive scrolling on smaller screens.
- **Proposed Visual Structure**:
  - White card container (`#FFFFFF`) with clean headings for Purpose, Data Collected, Retention, and Rights.
  - Clean typographic hierarchy with `#164D40` section titles and `#252B28` body copy.
  - Fixed bottom bar hosting `ConsentChoiceButtons` with strictly equal visual weight.
- **Required Components**: `ConsentChoiceButtons`, `FieldCard`.
- **Dependencies & Risks**: `consentServiceProvider`, `activeSurveyIdProvider`. Consent must be recorded in SQLite before navigating to `/checklist`.
- **Acceptance Criteria**: Equal visual weight buttons (identical 50 dp height, 1.5 px border); declining pops navigation; agreeing persists record.

---

### Screen 4: Pre-Recording Checklist (`/checklist`)
- **Current Implementation**: `mobile/lib/features/recording/presentation/checklist_screen.dart`
- **Main UX Problems**:
  - Raw `ListTile` items with default system colors (`Colors.green`, `Colors.orange`, `Colors.red`).
  - Hardcoded button color `Colors.teal`.
- **Proposed Visual Structure**:
  - Card-based layout with clean white diagnostic rows.
  - Fraud detection banner in soft red (`#FAECEB`) if mock GPS is active.
  - Sensor items (mic, GPS accuracy, battery %, storage space) styled with semantic status icons.
  - Proceed button (`FieldPrimaryButton`) enabled only when all checks pass.
- **Required Components**: `SensorStatusCard`, `FieldPrimaryButton`, `FraudAlertBanner`.
- **Dependencies & Risks**: `sensorServiceProvider` diagnostics.
- **Acceptance Criteria**: Blocked status prevents proceeding; mock GPS triggers prominent warning.

---

### Screen 5: Field Interview Recording (`/record`)
- **Current Implementation**: `mobile/lib/features/recording/presentation/recording_screen.dart`
- **Main UX Problems**:
  - Container styling around waveform and timer lacks unified card hierarchy.
  - Verification card has ad-hoc border colors.
- **Proposed Visual Structure**:
  - Centered layout on warm canvas.
  - Prominent recording indicator pill (`● RECORDING IN PROGRESS`) in soft crimson (`#FAECEB`).
  - Tabular timer in 56 sp bold (`04:32`) with `10:00` cap indicator.
  - White card container for the live 32-bar waveform visualizer.
  - Large 80 dp circular toggle button with red/forest green states.
  - Cryptographic evidence card displaying real SHA-256 hash in monospace font.
  - Dominant `FieldPrimaryButton` (54 dp) → "Save & Enqueue Survey".
- **Required Components**: `WaveformView`, `RecordingTimer`, `Sha256EvidenceCard`, `FieldPrimaryButton`.
- **Dependencies & Risks**: `recordingServiceProvider`, `databaseProvider`, `syncDaemonProvider`.
- **Acceptance Criteria**: Consent guard verified; SHA-256 hash computed on physical file; transitions to `/queue` on save.

---

### Screen 6: Offline Sync Queue (`/queue`)
- **Current Implementation**: `mobile/lib/features/queue/presentation/queue_screen.dart`
- **Main UX Problems**:
  - Generic `ListTile` items with raw system colors and thin dividers.
  - No clear visual differentiation between retryable failures and permanent issues.
- **Proposed Visual Structure**:
  - Clean card list on warm canvas.
  - Each survey represented as a white surface card with survey ID, byte size, language tag, and state badge.
  - Semantic status pills:
    - Queued: Amber clock (`#B7791F`).
    - Uploading: Blue progress (`#2D63A5`).
    - Synced: Emerald check (`#247A55`).
    - Failed: Orange retry badge (`#D97706`).
  - Empty state with clean line illustration and reassuring copy.
- **Required Components**: `QueueItemCard`, `SyncStateBadge`, `FieldEmptyState`.
- **Dependencies & Risks**: `databaseProvider.getAllSurveys()`.
- **Acceptance Criteria**: Immediate visual update on queue changes; clear retry actions for failed uploads.

---

### Screen 7: Survey Evidence Results (`/evidence`)
- **Current Implementation**: `mobile/lib/features/evidence/presentation/evidence_results_screen.dart`
- **Main UX Problems**:
  - Legend container uses raw grey tones.
  - Segment cards have busy layouts and inconsistent chip padding.
- **Proposed Visual Structure**:
  - Filter bar with compact semantic chips (Relevant, Off-Topic, Uncertain).
  - Segment cards on pure white surfaces:
    - Header: Topic tag, offset range (`1.2s - 4.8s`), relevance pill, sentiment icon.
    - Quoted transcript in soft background box.
    - Footer: Confidence percentage badge and "Play Clip" button.
  - AppBar action for immutable Evidence Access Audit Logs modal sheet.
- **Required Components**: `EvidenceSegmentCard`, `RelevanceChip`, `SentimentChip`, `AudioPlayButton`, `AuditLogsSheet`.
- **Dependencies & Risks**: `just_audio` player, `surveyDatabaseProvider.recordAccessLog()`.
- **Acceptance Criteria**: Clip playback triggers audio and writes immutable audit log into SQLite database.

---

### Screen 8: Supervisor Review Queue (`/review`)
- **Current Implementation**: `mobile/lib/features/review/presentation/supervisor_review_screen.dart`
- **Main UX Problems**:
  - Dense card layout with ad-hoc fraud tags.
  - Correction dialog lacks modern input styling.
- **Proposed Visual Structure**:
  - White surface cards highlighting low-confidence (<70%) or flagged surveys.
  - Standardized fraud risk badge (`FRAUD RISK: RAPID_DISPATCH`).
  - "Review" action opening modern modal dialog requiring mandatory audit reason.
  - AppBar button opening supervisor correction audit trail sheet.
- **Required Components**: `ReviewItemCard`, `FraudRiskBadge`, `CorrectionDialog`, `AuditTrailSheet`.
- **Dependencies & Risks**: Role guard in router (supervisor/admin only); `surveyDatabaseProvider.recordAuditEvent()`.
- **Acceptance Criteria**: Only supervisor/admin can access; correction requires reason and persists `AuditEvent`.

---

### Screen 9: Settings & Privacy (`/settings`)
- **Current Implementation**: `mobile/lib/features/settings/presentation/settings_screen.dart`
- **Main UX Problems**:
  - Stacked generic cards with inconsistent section headers.
- **Proposed Visual Structure**:
  - Surveyor profile summary card with avatar, role, and tenant tags.
  - Performance section with Lite Mode toggle card.
  - Preferences section with interface language dropdown and role switcher.
  - DPDP Compliance section with Citizen Consent Withdrawal button.
  - Outlined red "Sign Out" button at bottom.
- **Required Components**: `ProfileSummaryCard`, `SettingsSectionHeader`, `WithdrawalDialog`, `FieldSecondaryButton`.
- **Dependencies & Risks**: `authProvider`, `liteModeProvider`, `selectedLanguageProvider`.
- **Acceptance Criteria**: Lite mode toggle disables ambient motion; consent withdrawal queues audio destruction; logout redirects to `/login`.

---

### Screen 10: App Shell & Bottom Navigation
- **Current Implementation**: `mobile/lib/app/router.dart` (`AppScaffoldShell`)
- **Main UX Problems**:
  - Dark-themed `NavigationBar` with heavy dark green pill.
  - Inactive destinations look muddy and disabled.
- **Proposed Visual Structure**:
  - Solid white surface (`#FFFFFF`) with top hairline border (`#E5E4DD`).
  - Refined line icons (22 dp) with clear active/inactive states.
  - Active: `#164D40` icon and label with subtle indicator.
  - Inactive: `#707872` icon and label.
  - Role-guarded `Review` destination visible only for supervisors.
  - Proper safe-area padding for gestures.
- **Required Components**: `FieldBottomNavBar`.
- **Dependencies & Risks**: `GoRouter` shell route.
- **Acceptance Criteria**: Tab switches navigate correctly; role guard dynamically shows/hides Review tab.

---

## E. Phased Execution Plan

```
  ┌─────────────────────────────────────────────────────────────┐
  │                 PHASED EXECUTION PIPELINE                   │
  ├─────────────────────────────────────────────────────────────┤
  │ Phase 0: Discovery & Baseline Verification (Completed)      │
  │ Phase 1: Design Tokens, Theme & Global Foundation           │
  │ Phase 2: Shared Component Library (Atomic UI Widgets)       │
  │ Phase 3: Application Shell & Bottom Navigation Bar          │
  │ Phase 4: Home Dashboard & Quota Component                   │
  │ Phase 5: Core Survey Workflow (Consent, PreCheck, Record)   │
  │ Phase 6: Offline Queue & Evidence Playback Screens          │
  │ Phase 7: Secondary Screens (Login, Settings, Review)        │
  │ Phase 8: Accessibility, Localization & Responsive QA        │
  │ Phase 9: End-to-End Regression & Visual Verification        │
  └─────────────────────────────────────────────────────────────┘
```

### Phase 0: Discovery and Baseline Verification
- **Objective**: Audit existing codebase, analyze routes, verify test suite, and establish baseline performance.
- **Affected Files**: All files in `mobile/`.
- **Dependencies**: None.
- **Tasks**:
  1. Inspect existing screens, router, providers, database, and test suite.
  2. Run `flutter test` to establish verified baseline: 26 tests passing across 9 test suites.
  3. Run `flutter analyze` to establish verified static analysis baseline (0 issues found).
  4. Create and reconcile root-level `design.md` and `UI_REFACTOR_PLAN.md`.
- **Risks**: None (strictly read-only baseline).
- **Test Requirements**: `flutter test` passes 26/26 tests across 9 test files; `flutter analyze` passes with 0 issues.
- **Definition of Done**: Complete audit documented; design specifications and plan reconciled with repository realities.

---

### Phase 1: Foundation (Tokens, Typography, Spacing & Themes)
- **Objective**: Implement canonical design tokens, Material 3 light theme, and semantic extensions matching `design.md`.
- **Affected Files**:
  - `mobile/lib/core/design/tokens.dart`
  - `mobile/lib/core/design/theme.dart`
  - `mobile/lib/core/design/motion.dart`
  - `mobile/lib/app/app.dart`
- **Dependencies**: Phase 0.
- **Tasks**:
  1. Update `AppColors` with warm canvas (`#F6F5F0`), white surface (`#FFFFFF`), forest green (`#164D40`), muted gold (`#D9B45B`), and semantic status tokens.
  2. Refactor `FieldSemanticColors` theme extension with high-contrast sunlight colors.
  3. Define `AppSpacing`, `AppRadii`, and `AppShadows`.
  4. Configure `AppTheme.light()` with Material 3 styling and `#F6F5F0` scaffold background.
  5. Set `AppTheme.dark()` to follow high-contrast field guidelines.
- **Risks**: Token changes could temporarily alter un-refactored widgets.
- **Test Requirements**: Unit test verifying `ThemeExtension` lerp and color values.
- **Definition of Done**: `tokens.dart` and `theme.dart` match `design.md` exactly; `flutter analyze` passes with 0 errors.

---

### Phase 2: Shared Component Library
- **Objective**: Build or refactor the atomic component library in `mobile/lib/core/design/components/`.
- **Affected Files**:
  - `mobile/lib/core/design/components/connectivity_badge.dart`
  - `mobile/lib/core/design/components/language_pill_selector.dart`
  - `mobile/lib/core/design/components/progress_ring.dart` (refactor to clean single gauge)
  - `mobile/lib/core/design/components/consent_choice_buttons.dart`
  - `mobile/lib/core/design/components/stat_card.dart`
  - `mobile/lib/core/design/components/waveform_view.dart`
  - `mobile/lib/core/design/components/ambient_header.dart`
- **Dependencies**: Phase 1.
- **Tasks**:
  1. Update `ConnectivityBadge` with soft mint/amber backgrounds and 1 px borders.
  2. Refactor `LanguagePillSelector` to use `#164D40` active fill and anti-wrap pills.
  3. Refactor `ProgressRing` to display a single circular gauge without duplicate linear bar.
  4. Ensure `ConsentChoiceButtons` maintains strictly equal visual weight (outlined, 50 dp).
  5. Refactor `WaveformView` with crisp card container and Lite Mode fallback.
  6. Refactor `AmbientHeader` with subtle ivory-to-sage drifting gradient.
- **Risks**: Component signature changes could break existing consumers.
- **Test Requirements**: `test/phase3_ui_redesign_test.dart` passes all atomic tests.
- **Definition of Done**: All components adhere to tokens, touch targets (≥48 dp), and contrast ratios.

---

### Phase 3: Navigation & Application Shell
- **Objective**: Modernize the bottom navigation bar and app scaffold shell.
- **Affected Files**:
  - `mobile/lib/app/router.dart`
- **Dependencies**: Phase 1, Phase 2.
- **Tasks**:
  1. Redesign `AppScaffoldShell`:
     - White bottom bar surface (`#FFFFFF`) with 1 px top border (`#E5E4DD`).
     - Refined line icons with `#164D40` active color and `#707872` inactive color.
     - Subtle active indicator (compact pill or accent dot).
     - Full safe-area inset handling for edge-to-edge Android/iOS navigation.
  2. Verify role-gated Review tab for supervisors.
- **Risks**: Navigation state loss during tab switching.
- **Test Requirements**: `test/router_and_role_guards_test.dart` passes.
- **Definition of Done**: Bottom nav matches reference aesthetics; touch targets ≥48 dp; tab routing preserved.

---

### Phase 4: Home Dashboard Refactor
- **Objective**: Transform the field surveyor dashboard into a clean, operational command center.
- **Affected Files**:
  - `mobile/lib/features/home/presentation/home_screen.dart`
- **Dependencies**: Phase 1, Phase 2, Phase 3.
- **Tasks**:
  1. Implement warm canvas background (`#F6F5F0`).
  2. Clean up header with user avatar, name, tenant, and ward tag.
  3. Embed anti-wrap `LanguagePillSelector`.
  4. Replace cluttered progress gauge with single-ring `ProgressRing`.
  5. Make "Start New Household Survey" dominant (56 dp height, `#164D40` fill).
  6. Subordinate "View Offline Queue Status" to secondary outlined style.
  7. Render 2-column metric tiles with soft icon circles.
  8. Refactor Background Evidence Sync card with 1-tap "Sync Now" trigger.
  9. Add supervisor banner conditionally.
- **Risks**: Layout overflow on 360 dp width screens.
- **Test Requirements**: `test/phase3_ui_redesign_test.dart` (200% font scale test on HomeScreen).
- **Definition of Done**: Home screen matches Section 8.2; no overflow; clean visual hierarchy.

---

### Phase 5: Core Survey Workflows
- **Objective**: Refactor the active survey capture sequence (`/consent` → `/checklist` → `/record`).
- **Affected Files**:
  - `mobile/lib/features/consent/presentation/consent_screen.dart`
  - `mobile/lib/features/recording/presentation/checklist_screen.dart`
  - `mobile/lib/features/recording/presentation/recording_screen.dart`
- **Dependencies**: Phase 1, Phase 2.
- **Tasks**:
  1. `ConsentScreen`:
     - Clean white card layout with formatted DPDP legal notice sections.
     - Enforce `ConsentChoiceButtons` equal weight at the bottom.
  2. `ChecklistScreen`:
     - White cards for sensor diagnostics with semantic status icons.
     - Prominent mock GPS alert banner in soft red.
     - Proceed button enabled only on all-pass.
  3. `RecordingScreen`:
     - Pulsating recording badge (`● RECORDING IN PROGRESS`).
     - Tabular timer in 56 sp bold.
     - Real-time waveform in white card with Lite Mode fallback.
     - 80 dp circular record toggle.
     - SHA-256 evidence card in monospace font.
     - "Save & Enqueue Survey" primary CTA.
- **Risks**: Hardware sensor timing; consent persistence verification.
- **Test Requirements**: `test/phase2_capture_and_evidence_test.dart` passes.
- **Definition of Done**: Entire capture flow works seamlessly; consent enforced in code; SHA-256 hash verified.

---

### Phase 6: Offline Queue & Evidence Workflows
- **Objective**: Refactor offline sync queue and evidence playback results.
- **Affected Files**:
  - `mobile/lib/features/queue/presentation/queue_screen.dart`
  - `mobile/lib/features/evidence/presentation/evidence_results_screen.dart`
- **Dependencies**: Phase 1, Phase 2.
- **Tasks**:
  1. `QueueScreen`:
     - White surface cards for each survey item.
     - Semantic status pills (queued, uploading, synced, failed).
     - Empty state with line illustration.
     - Manual sync trigger.
  2. `SurveyResultsViewScreen`:
     - Top filter chips for Relevance (Relevant, Off-Topic, Uncertain).
     - White segment cards with topic tag, transcript box, confidence badge, and "Play Clip" button.
     - Access logs modal bottom sheet for immutable audit inspection.
- **Risks**: Audio playback lifecycle; SQLite query latency.
- **Test Requirements**: `test/evidence_clip_playback_test.dart`, `test/phase4_results_review_and_hardening_test.dart`.
- **Definition of Done**: Audio clips play; access logs written to SQLite; queue updates reactively.

---

### Phase 7: Secondary Screens (Login, Settings, Supervisor Review)
- **Objective**: Bring Login, Settings, and Supervisor Review screens into 100% visual consistency.
- **Affected Files**:
  - `mobile/lib/features/auth/presentation/login_screen.dart`
  - `mobile/lib/features/settings/presentation/settings_screen.dart`
  - `mobile/lib/features/review/presentation/supervisor_review_screen.dart`
- **Dependencies**: Phase 1, Phase 2.
- **Tasks**:
  1. `LoginScreen`:
     - Warm canvas, centered white card, forest green branding, standardized text fields.
  2. `SettingsScreen`:
     - Surveyor profile card, Lite Mode toggle switch, interface language selector, role switcher.
     - DPDP consent withdrawal modal dialog with audio destruction trigger.
     - Outlined red sign-out action.
  3. `SupervisorReviewScreen`:
     - Low-confidence review cards with fraud risk tags.
     - Correction dialog requiring mandatory audit reason.
     - Supervisor audit trail bottom sheet.
- **Risks**: Role switching edge cases.
- **Test Requirements**: `test/supervisor_review_test.dart`.
- **Definition of Done**: All secondary screens use canonical tokens; zero raw un-themed controls remain.

---

### Phase 8: Accessibility, Localization & Responsive QA
- **Objective**: Validate screen scaling, Devanagari rendering, touch ergonomics, and assistive tech.
- **Affected Files**: All presentation files.
- **Dependencies**: Phases 1–7.
- **Tasks**:
  1. Verify 200% font scaling across all 9 screens without `RenderFlex` overflow.
  2. Test Hindi and Marathi text expansion: ensure zero matra clipping.
  3. Audit touch targets: verify all interactive controls meet 48×48 dp minimum.
  4. Verify TalkBack/VoiceOver semantic labels on icon buttons and status indicators.
  5. Test on 360×640 dp budget screen size and 430×932 dp flagship size.
- **Risks**: Devanagari text overflow in compact chips.
- **Test Requirements**: Font scaling widget tests; accessibility audits.
- **Definition of Done**: 0 overflow errors at 2.0x text scale; touch targets ≥48 dp; full ARB localization verified.

---

### Phase 9: Regression & Visual QA
- **Objective**: Run full test suite, verify offline kill-recovery, and perform final visual polish pass.
- **Affected Files**: All files.
- **Dependencies**: Phases 1–8.
- **Tasks**:
  1. Run complete automated test suite (`flutter test`).
  2. Run static analysis (`flutter analyze`) to ensure 0 errors and warnings.
  3. Perform SQLite kill-and-restart persistence test (`sqlite_persistence_kill_recovery_test.dart`).
  4. Verify visual alignment against reference screenshots.
- **Risks**: None.
- **Test Requirements**: All 26+ test cases passing; 0 analyzer warnings.
- **Definition of Done**: 100% test pass rate; visual audit sign-off.

---

## F. Prioritization Matrix

| Priority | Scope / Deliverable | Rationale |
|---|---|---|
| **P0** | **Design Tokens & Theme Foundation** (`tokens.dart`, `theme.dart`) | Blocks all screen refactoring; defines warm canvas, cards, and primary colors. |
| **P0** | **DPDP Consent Neutrality** (`consent_screen.dart`, `consent_choice_buttons.dart`) | Regulatory legal requirement under India DPDP Act 2023; must maintain equal visual weight. |
| **P0** | **App Shell & Bottom Navigation Bar** (`router.dart`) | Highest user-requested priority; replaces heavy dark nav bar with minimal line-art bar. |
| **P1** | **Home Dashboard Modernization** (`home_screen.dart`) | Primary operational screen used by field surveyors hundreds of times per day. |
| **P1** | **Survey Recording & Evidence Integrity** (`recording_screen.dart`) | Core business function; audio capture, live waveform, SHA-256 evidence hashing. |
| **P1** | **Offline Queue Modernization** (`queue_screen.dart`) | Critical field workflow; tracks local storage vs. cloud synchronization. |
| **P2** | **Pre-Recording Diagnostics** (`checklist_screen.dart`) | Hardware check screen; refactor into clean white diagnostic cards. |
| **P2** | **Survey Evidence & Playback** (`evidence_results_screen.dart`) | Post-survey verification and access audit logging. |
| **P2** | **Supervisor Review & QA** (`supervisor_review_screen.dart`) | Low-confidence classification oversight and correction audit logging. |
| **P2** | **Login & Authentication** (`login_screen.dart`) | Entry point; needs consistent warm canvas and card styling. |
| **P2** | **Settings & Privacy** (`settings_screen.dart`) | Profile, Lite Mode, language switching, consent withdrawal. |
| **P3** | **Non-Essential Visual Polish & Micro-Interactions** | Button press animations, smooth list transitions, skeleton loaders. |

---

## G. Regression Protection

The refactoring is strictly bounded to the presentation layer. The following core systems must remain untouched and continuously verified:

1. **Navigation & Routes**: All GoRouter paths (`/login`, `/`, `/consent`, `/checklist`, `/record`, `/queue`, `/evidence`, `/review`, `/settings`) must retain exact paths and role guards.
2. **Authentication & Authorization**: `authProvider` and `UserRole` guards must continue controlling access to supervisor routes.
3. **Hardware Sensor Diagnostics**: `sensorServiceProvider` must continue performing real microphone, GPS accuracy, battery, and mock location checks.
4. **Consent Enforcement in Code**: `recordingServiceProvider.startRecording()` must continue throwing `ConsentMandatoryException` if consent is not persisted.
5. **Cryptographic SHA-256 Hasher**: SHA-256 calculation on recorded audio files must match byte-for-byte with physical disk files.
6. **SQLite Persistent Database**: Drift/SQLite tables (`surveys`, `sync_queue`, `access_logs`, `audit_events`) must preserve schemas and survival across app termination.
7. **Offline Sync Daemon**: Background upload daemon with exponential backoff and connectivity change listener must remain active.
8. **PII Scrubbing**: `AppLogger.redact()` must continue scrubbing audio paths, GPS coordinates, and auth tokens.
9. **Devanagari Localization**: All strings must continue loading from `AppLocalizations` delegates in English, Hindi, and Marathi.

---

## H. Completion Checklist

### Phase 1: Foundation
- [x] `tokens.dart` updated with warm canvas (`#F6F5F0`), white surface (`#FFFFFF`), forest green (`#164D40`), muted gold (`#D9B45B`).
- [x] `theme.dart` updated with Material 3 light theme and `FieldSemanticColors`.
- [x] `AppSpacing` and `AppRadii` standard tokens configured.
- [x] `flutter analyze` runs with 0 errors.

### Phase 2: Shared Components
- [x] `ConnectivityBadge` refactored with soft mint/amber backgrounds (Rule 6 compliant).
- [x] `LanguagePillSelector` refactored with anti-wrap chips for EN, HI, MR.
- [x] `ProgressRing` refactored to single circular gauge without duplicate linear bar.
- [x] `ConsentChoiceButtons` verified for strictly equal visual weight (Rule 7 compliant).
- [x] `WaveformView` refactored with clean card container and Lite Mode fallback.
- [x] `test/phase3_ui_redesign_test.dart` passes.

### Phase 3: Shell & Navigation
- [x] Bottom navigation bar refactored with solid white background and hairline top border.
- [x] Active destination styled with `#164D40` icon, label, and subtle indicator.
- [x] Inactive destinations styled with `#707872`.
- [x] Role-guarded Review tab dynamically shown for supervisors.
- [x] Safe-area padding respects device gesture bar.
- [x] `test/router_and_role_guards_test.dart` passes.

### Phase 4: Home Dashboard
- [x] Scaffold background set to `#F6F5F0`.
- [x] Ambient header styled with user avatar, name, and ward info.
- [x] Single circular quota gauge rendered cleanly.
- [x] Dominant primary button (56 dp) triggers "Start New Household Survey".
- [x] Secondary outlined button triggers "View Offline Queue Status".
- [x] 2-column quick metric tiles rendered with soft icon circles.
- [x] Background sync card rendered with 1-tap "Sync Now" button.
- [x] 200% font scale test passes without layout overflow.

### Phase 5: Core Survey Workflow
- [x] `ConsentScreen` displays formatted DPDP notice with equal-weight choice buttons.
- [x] `ChecklistScreen` displays clean white sensor cards and mock GPS warning banner.
- [x] `RecordingScreen` displays pulsating recording badge, 56 sp timer, waveform, 80 dp toggle, SHA-256 card, and enqueue CTA.
- [x] `test/phase2_capture_and_evidence_test.dart` passes.

### Phase 6: Queue & Evidence
- [x] `QueueScreen` displays clean white survey cards with semantic status pills.
- [x] `SurveyResultsViewScreen` displays filter chips, segment cards, and "Play Clip" buttons.
- [x] Evidence Access Audit Logs modal sheet inspects playback history.
- [x] `test/evidence_clip_playback_test.dart` and `test/phase4_results_review_and_hardening_test.dart` pass.

### Phase 7: Secondary Screens
- [x] `LoginScreen` refactored with warm canvas, white card, and standardized inputs.
- [x] `SettingsScreen` refactored with profile card, Lite Mode toggle, and consent withdrawal dialog.
- [x] `SupervisorReviewScreen` refactored with low-confidence cards, fraud tags, and correction dialog.
- [x] `test/supervisor_review_test.dart` passes.

### Phase 8 & 9: Verification
- [x] All 26+ automated tests passing in `mobile/test/`.
- [x] 0 analyzer warnings in `flutter analyze`.
- [x] Zero dark canvas remnants anywhere in the application.
- [x] Visual sign-off against modern minimal reference screenshots.

