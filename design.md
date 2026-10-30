# Political & Civic Field-Survey Mobile Application: Visual Design System & UI/UX Specification (`design.md`)

**Target Product**: Field Survey Engine (`field_survey_app`)  
**Design Reference Aesthetic**: Modern Minimal Light UI (Warm Ivory Canvas, Deep Forest Green Primary Accents, Clean White Card Surfaces, Subtle Muted-Gold Highlights)  
**Technical Framework**: Flutter (Material 3, Flutter Riverpod, GoRouter, Drift SQLite)  
**Document Status**: Official Single Source of Truth (SSOT) for UI/UX Redesign  

---

## Section 1 — Purpose and Scope

### 1.1 Objective
This specification defines the comprehensive visual and interaction redesign of the **Field Survey Engine** mobile application. The existing interface employs a heavy, dense, dark-green dashboard aesthetic (`#0B1412` canvas with dark teal panels) that suffers from severe outdoor glare vulnerability under direct sunlight, cluttered information grouping, redundant progress indicators, and an unrefined bottom navigation bar.

The redesigned product translates the aesthetic discipline of high-end, minimal mobile applications into a specialized tool for civic, electoral, and political field operations. The new visual identity delivers:
- A warm off-white canvas (`#F6F5F0`) paired with crisp white cards (`#FFFFFF`) for optimal daylight contrast.
- Authoritative deep forest-green primary accents (`#164D40`) anchoring key actions and active navigation.
- Restrained muted-gold highlights (`#D9B45B`) for secondary emphasis and progress accents.
- High-contrast, dark typography (`#252B28`) ensuring effortless readability during rapid door-to-door field surveys.
- A streamlined, elegant bottom navigation bar with clear active-state indicators and generous touch ergonomics.

### 1.2 Target Users & Operating Environment
1. **Field Surveyors**: Door-to-door workers conducting high-volume household surveys, capturing citizen consent, recording audio statements, and monitoring daily targets under varying outdoor lighting conditions.
2. **Field Supervisors**: Regional team leads inspecting surveyor quotas, auditing low-confidence classifications, and reviewing flagged surveys in field offices or vehicles.
3. **Campaign Analysts & Administrators**: Oversight personnel configuring campaigns, reviewing audit trails, and monitoring synchronization health.

### 1.3 Platform & Physical Device Constraints
- **Primary Platform**: Android & iOS (Flutter 3.x), responsive from compact budget devices (360×640 dp, 2 GB RAM) up to modern high-resolution flagships (430×932 dp).
- **Physical Environment**: Direct sunlight, high ambient noise, intermittent connectivity (offline-first with background cellular sync), one-handed walking usage.
- **Hardware Profile**: Low-power CPU/GPU budget. Looping animations and memory-heavy shaders must automatically deactivate under **Lite Mode** or system battery-saver states.

### 1.4 Non-Negotiable Governance & Architectural Constraints
1. **Zero Business Logic Regressions**: Preserve all existing Riverpod providers, GoRouter paths, SQLite tables, permission services, audio recording pipelines, and sensor diagnostics.
2. **DPDP Statutory Consent Neutrality**: Under Section 6 of the Digital Personal Data Protection Act 2023, consent must be free, specific, and informed. The application enforces a strict product safeguard: **equal visual weight** between affirmative and negative consent options (`ConsentChoiceButtons`). Primary filled buttons must never be used to nudge or coerce consent decisions.
3. **Data Integrity & Auditability**: Audio SHA-256 evidence hashing, immutable playback access logs (`EvidenceAccessLog`), and supervisor correction audit events (`AuditEvent`) must retain their full UI entry points and data bindings.
4. **Offline First**: All states (recorded, queued, uploading, synced, failed) must be clearly communicated with distinct icons and text labels—never through color alone.

---

## Section 2 — Current-State Audit

### 2.1 Codebase Structure
The mobile application is located at `mobile/` and structured as a feature-layered Flutter application:
- `mobile/lib/app/`: Root application shell (`app.dart`), route definitions and shell navigation (`router.dart`).
- `mobile/lib/core/design/`: Design tokens (`tokens.dart`), themes (`theme.dart`), motion constants (`motion.dart`), Lite Mode state (`lite_mode_provider.dart`), and atomic widgets (`components/`).
- `mobile/lib/core/database/`: Drift SQLite persistent database layer (`sqlite_survey_database.dart`).
- `mobile/lib/core/l10n/`: Localized strings in English, Hindi, and Marathi (`app_*.arb`).
- `mobile/lib/features/`: Feature modules including `auth`, `home`, `consent`, `recording`, `location`, `queue`, `evidence`, `review`, and `settings`.

### 2.2 Screen Inventory & UX Defect Analysis

| Screen / Route | Current Implementation | Usability, Hierarchy & Visual Defects |
|---|---|---|
| **Login** (`/login`) | `LoginScreen` in `features/auth/presentation/login_screen.dart` | Uses raw hardcoded `Colors.teal`, standard `OutlineInputBorder`, lacks the warm canvas, no visual connection to the modern brand system. |
| **Home Dashboard** (`/`) | `HomeScreen` in `features/home/presentation/home_screen.dart` | **Severe Visual Heaviness**: Dark green background (`#0B1412`), dense stacking. **Redundancy**: `ProgressRing` renders both a circular gauge and a linear bar. **Action Competition**: "Start New Survey" and "View Queue" stack as equal pills. **Muddy Bottom Nav**: Heavy dark teal pill wraps active icon, making inactive icons look disabled. |
| **DPDP Consent** (`/consent`) | `ConsentScreen` in `features/consent/presentation/consent_screen.dart` | Light blue card overlay (`Colors.blue.shade50.withAlpha(80)`) clashes with the dark theme. Scrolling text block requires excessive scrolling on 360dp devices. |
| **Pre-Recording Checklist** (`/checklist`) | `ChecklistScreen` in `features/recording/presentation/checklist_screen.dart` | Generic `ListTile` items with raw system colors (`Colors.green`, `Colors.orange`, `Colors.red`). Hardcoded button background `Colors.teal` without design tokens. |
| **Interview Recording** (`/record`) | `RecordingScreen` in `features/recording/presentation/recording_screen.dart` | Waveform visualizer sits in an unstyled container. Tabular timer lacks visual grouping. Secondary verification card has inconsistent teal border styling. |
| **Offline Sync Queue** (`/queue`) | `QueueScreen` in `features/queue/presentation/queue_screen.dart` | Raw `ListTile` items separated by plain dividers. Queue states use hardcoded colors (`Colors.orange`, `Colors.blue`, `Colors.green`) rather than semantic tokens. |
| **Survey Evidence Results** (`/evidence`) | `SurveyResultsViewScreen` in `features/evidence/presentation/evidence_results_screen.dart` | Evidence legend cards have low visual separation. Chips for relevance, sentiment, and confidence have disparate padding and corner radii. |
| **Supervisor Review** (`/review`) | `SupervisorReviewScreen` in `features/review/presentation/supervisor_review_screen.dart` | Dense card layout. Fraud warning tags use raw `Colors.red.shade100` and `Colors.amber.shade100` with ad-hoc styling. |
| **Settings & Privacy** (`/settings`) | `SettingsScreen` in `features/settings/presentation/settings_screen.dart` | Profile card, Lite Mode toggle, and role switcher are stacked in generic cards with zero spacing hierarchy. |
| **App Shell & Nav** | `AppScaffoldShell` in `app/router.dart` | Default Material 3 `NavigationBar` with dark theme styling. Large pill indicator distracts from screen content and lacks the refined minimal line-icon aesthetic of the reference. |

---

## Section 3 — Visual Design Principles

```
  ┌─────────────────────────────────────────────────────────────┐
  │                 MODERN MINIMAL FIELD UI                     │
  ├─────────────────────────────────────────────────────────────┤
  │  [ Warm Ivory Canvas ]        #F6F5F0  (Glared-resistant)   │
  │  [ Crisp White Cards ]        #FFFFFF  (Soft 1px borders)   │
  │  [ Deep Forest Primary ]      #164D40  (Authoritative Hero) │
  │  [ Muted Gold Accents ]       #D9B45B  (Subtle High-Value)  │
  │  [ High-Contrast Charcoal ]   #252B28  (Razor-sharp text)   │
  └─────────────────────────────────────────────────────────────┘
```

1. **Sunlight-First Contrast**: Outdoor survey environments suffer from harsh sun glare. The dark theme is replaced by a warm off-white canvas (`#F6F5F0`) paired with pure white cards (`#FFFFFF`) and dark charcoal typography (`#252B28`). This produces an 11.8:1 contrast ratio that eliminates outdoor reflections.
2. **Deep Forest Authority**: Forest green (`#164D40`) is applied with strict intentionality: the daily quota hero card, the primary action button, and the active navigation destination. Secondary controls remain neutral or outlined.
3. **Card-Based Spatial Discipline**: Information is segmented into clearly defined cards featuring a 16 dp corner radius, a subtle 1 px hairline border (`#E5E4DD`), and soft, low-opacity elevation (`0 2px 8px rgba(0,0,0,0.04)`). Heavy shadows and glassmorphic overlays are strictly prohibited.
4. **Action Clarity & Hierarchy**: Each screen features exactly one dominant primary action (52–56 dp touch target). Secondary options use subtle light surface buttons (`#F0EFE9`) or refined hairline borders.
5. **Ergonomic Field Navigation**: The bottom navigation bar uses an airy, warm white background, minimal line icons, and a subtle active indicator dot/pill. It leaves ample clearance for the system gesture bar.

---

## Section 4 — Design Tokens

### 4.1 Canonical Color Tokens

| Token Name | HEX Value | RGB | Semantic Role & Usage | Contrast Ratio (vs Canvas #F6F5F0) | Contrast Ratio (vs Card #FFFFFF) |
|---|---|---|---|---|---|
| `canvasBackground` | `#F6F5F0` | 246, 245, 240 | Main screen background canvas | Base (1.0:1) | 1.1:1 |
| `surfaceCard` | `#FFFFFF` | 255, 255, 255 | Primary cards, sheets, dialog surfaces | 1.1:1 | Base (1.0:1) |
| `surfaceSubtle` | `#F0EFE9` | 240, 239, 233 | Grouped controls, secondary buttons, search bars | 1.05:1 | 1.15:1 |
| `primaryForest` | `#164D40` | 22, 77, 64 | Hero cards, primary buttons, active nav icons | 9.11:1 (AAA) | 9.96:1 (AAA) |
| `primaryPressed` | `#103D33` | 16, 61, 51 | Active button press, active list item touch | 11.8:1 (AAA) | 12.9:1 (AAA) |
| `primarySoft` | `#E6F0EB` | 230, 240, 235 | Selected pill background, active indicator wash | 1.12:1 | 1.22:1 |
| `accentGold` | `#D9B45B` | 217, 180, 91 | Progress accents, high-value highlights, badges | 1.8:1 (decorative) | 1.95:1 (decorative) |
| `accentGoldSoft` | `#FDF4D8` | 253, 244, 216 | Gold badge background, quota highlight card | 1.05:1 | 1.14:1 |
| `textPrimary` | `#252B28` | 37, 43, 40 | Page titles, card headings, primary data values | 13.14:1 (AAA) | 14.36:1 (AAA) |
| `textSecondary` | `#555E57` | 85, 94, 87 | Field labels, descriptive subtitles, inactive nav | 6.18:1 (AA) | 6.75:1 (AA) |
| `textMuted` | `#767E78` | 118, 126, 120 | Non-essential metadata, timestamps, hints | 3.80:1 (decorative only) | 4.15:1 (decorative only) |
| `borderHairline` | `#E5E4DD` | 229, 228, 221 | 1 px card borders, input borders, dividers | 1.1:1 | 1.2:1 |
| `borderFocused` | `#164D40` | 22, 77, 64 | Focused input borders, active card selection | 9.11:1 (AAA) | 9.96:1 (AAA) |
| `statusOnline` | `#1E7852` | 30, 120, 82 | Online indicator, sync completed, verified | 4.88:1 (AA) | 5.33:1 (AA) |
| `statusOnlineSoft`| `#E7F4EE` | 231, 244, 238 | Online pill background | 1.1:1 | 1.2:1 |
| `statusWarning` | `#9A6208` | 154, 98, 8 | Offline warning, queued surveys, low confidence | 4.72:1 (AA) | 5.15:1 (AA) |
| `statusWarningSoft`|`#FDF6E9` | 253, 246, 233 | Warning pill background | 1.05:1 | 1.15:1 |
| `statusError` | `#BA2C27` | 186, 44, 39 | Active recording, mock GPS alert, validation fail | 4.95:1 (AA) | 5.41:1 (AA) |
| `statusErrorSoft` | `#FAECEB` | 250, 236, 235 | Recording badge background, error alert box | 1.1:1 | 1.2:1 |
| `statusInfo` | `#1D58A7` | 29, 88, 167 | Informational banners, audit access logs | 5.12:1 (AA) | 5.60:1 (AA) |
| `statusInfoSoft` | `#EBF2FA` | 235, 242, 250 | Info banner background | 1.1:1 | 1.2:1 |
| `controlDisabled` | `#D9DAD5` | 217, 218, 213 | Disabled button background, inactive toggle track | 1.4:1 | 1.5:1 |

### 4.2 Spacing & Grid System
Based strictly on a 4 dp mathematical grid:
- `AppSpacing.xxs` = 4.0 dp (Icon-to-text gaps, badge internal padding)
- `AppSpacing.xs`  = 8.0 dp (Small element gaps, chip spacing, tight list padding)
- `AppSpacing.sm`  = 12.0 dp (Form field internal vertical padding, inter-badge gaps)
- `AppSpacing.md`  = 16.0 dp (Standard screen side margin, card interior padding)
- `AppSpacing.lg`  = 20.0 dp (Hero card interior padding, section gaps)
- `AppSpacing.xl`  = 24.0 dp (Major section separation, sheet padding)
- `AppSpacing.xxl` = 32.0 dp (Screen header top margin, empty state illustration gap)
- `AppSpacing.hero`= 40.0 dp (Major workflow step spacing)

### 4.3 Corner Radii
- `AppRadii.xs`    = 6.0 dp (Micro badges, confidence chips, fraud tags)
- `AppRadii.sm`    = 10.0 dp (Form input fields, dropdown containers)
- `AppRadii.card`  = 16.0 dp (Standard cards, metric tiles, review items)
- `AppRadii.hero`  = 20.0 dp (Hero quota card, modal bottom sheets)
- `AppRadii.button`= 28.0 dp (Standard touch buttons, primary pills)
- `AppRadii.pill`  = 999.0 dp (Language pills, connectivity badge, circular avatars)

### 4.4 Elevation & Soft Shadows
```dart
class AppShadows {
  // Soft, warm card elevation (replaces heavy dark drop shadows)
  static const card = [
    BoxShadow(
      color: Color(0x0A000000), // 4% black
      offset: Offset(0, 2),
      blurRadius: 8,
      spreadRadius: 0,
    ),
  ];

  // Floating bottom navigation bar shadow
  static const navBar = [
    BoxShadow(
      color: Color(0x0F000000), // 6% black
      offset: Offset(0, -2),
      blurRadius: 12,
      spreadRadius: 0,
    ),
  ];
}
```

### 4.5 Touch Targets & Ergonomic Standards
- `AppTouchTargets.minTarget`     = 48.0 dp (All interactive buttons, chips, icons)
- `AppTouchTargets.primaryAction` = 54.0 dp (Dominant survey triggers and CTAs)
- `AppTouchTargets.heroAction`    = 58.0 dp (Start Household Survey main action)

---

## Section 5 — Typography and Localization

### 5.1 Type Scale Specification
The application uses the system sans-serif family (Inter / Roboto) with automatic Devanagari fallback:

| Token Name | Weight | Size (sp) | Line Height | Usage |
|---|---|---|---|---|
| `displayHero` | Bold (w700) | 32.0 | 38.0 | Hero quota numbers, primary recording timer |
| `headingLarge` | Bold (w700) | 22.0 | 28.0 | Screen titles, login header, welcome banner |
| `headingMedium` | SemiBold (w600) | 18.0 | 24.0 | Card titles, section headings, sheet titles |
| `bodyLarge` | Medium (w500) | 15.0 | 22.0 | Form input text, primary button labels, evidence text |
| `bodyMedium` | Regular (w400) | 13.0 | 18.0 | Field labels, secondary copy, review items |
| `caption` | Medium (w500) | 11.0 | 15.0 | Badges, timestamps, surveyor metadata |
| `numericMetric` | Bold (w700) | 20.0 | 24.0 | Tabular numbers on stat cards & quota indicators |

### 5.2 Multilingual Devanagari Rules (Hindi & Marathi)
1. **Vertical Expansion Safeguard**: Hindi (`हिन्दी`) and Marathi (`मराठी`) use upper matras (ै, ौ, ं) and lower matras (ु, ू, ृ). Line-height multipliers must be set to `1.35` minimum to prevent matra clipping.
2. **Anti-Wrap Pill Guarantee**: Containers displaying language pills must enforce horizontal auto-fit or horizontal scrolling so words like `English`, `हिन्दी`, and `मराठी` never break across lines.
3. **Tabular Numerals**: Timers, percentages, and survey counters must specify `fontFeatures: [FontFeature.tabularFigures()]` to prevent layout shudder as numbers count up.

---

## Section 6 — Layout and Navigation

### 6.1 Standard Screen Anatomy
```
 ┌─────────────────────────────────────────────────────────────┐
 │ [Status Bar]                                       9:41 AM  │
 ├─────────────────────────────────────────────────────────────┤
 │ [App Bar]  ← Title / Branding             [Online Badge]   │
 ├─────────────────────────────────────────────────────────────┤
 │ [Canvas Body: #F6F5F0]                                      │
 │                                                             │
 │  ┌───────────────────────────────────────────────────────┐  │
 │  │ Card Surface (#FFFFFF)                                │  │
 │  │ 1px border: #E5E4DD | Radius: 16dp                    │  │
 │  │ Padding: 16-20dp                                      │  │
 │  └───────────────────────────────────────────────────────┘  │
 │                                                             │
 │  ┌───────────────────────────────────────────────────────┐  │
 │  │ Primary Action (54dp, #164D40, White Text)            │  │
 │  └───────────────────────────────────────────────────────┘  │
 │                                                             │
 ├─────────────────────────────────────────────────────────────┤
 │ [Bottom Nav Bar: #FFFFFF, subtle hairline top border]       │
 │   ⌂ Home      ☁ Queue      ≡ Evidence     ⚙ Settings       │
 └─────────────────────────────────────────────────────────────┘
```

### 6.2 Redesigned Bottom Navigation Bar (`FieldBottomNavBar`)
Inspired by the clean, minimal line-art navigation in the reference screenshots:
- **Background**: Solid white (`#FFFFFF`) with a top hairline border (`#E5E4DD`, 1 px).
- **Height**: 64 dp + device bottom safe-area inset (total 88–98 dp on gesture phones).
- **Icon Style**: 22 dp refined outline line icons.
- **Active Destination**:
  - Icon: Solid/weighted deep forest green (`#164D40`).
  - Label: Deep forest green (`#164D40`), 11 sp, semi-bold (`w600`).
  - Indicator: A subtle 4×16 dp rounded pill indicator or compact pill highlight (`#E6F0EB`) behind the icon. **No oversized, muddy dark pills.**
- **Inactive Destination**:
  - Icon: Refined outline slate grey (`#707872`).
  - Label: Slate grey (`#707872`), 11 sp, medium (`w500`).
- **Destinations Based on Actual Routes**:
  1. `Home` (`/`) → `Icons.home_outlined` / `Icons.home`
  2. `Queue` (`/queue`) → `Icons.cloud_sync_outlined` / `Icons.cloud_sync`
  3. `Evidence` (`/evidence`) → `Icons.graphic_eq_outlined` / `Icons.graphic_eq`
  4. `Review` (`/review`) → `Icons.fact_check_outlined` / `Icons.fact_check` (*Only visible for supervisor/admin roles*)
  5. `Settings` (`/settings`) → `Icons.settings_outlined` / `Icons.settings`

---

## Section 7 — Component Library

### 7.1 App Bar (`FieldAppBar`)
- Background: Warm off-white (`#F6F5F0`) matching canvas. Elevation: 0.
- Title: 18 sp bold in `#252B28`.
- Action Area: Right-aligned `ConnectivityBadge` with 16 dp end padding.

### 7.2 Connectivity Badge (`ConnectivityBadge`)
- **Online (4G)**: Soft mint background (`#E7F4EE`), emerald border (`#247A55`, 1 px), emerald icon (`Icons.wifi`, 14 dp), emerald text (`#247A55`, 11 sp bold).
- **Offline (Queued)**: Soft amber background (`#FDF6E9`), amber border (`#B7791F`, 1 px), amber icon (`Icons.wifi_off`, 14 dp), amber text (`#B7791F`, 11 sp bold).
- Rule 6 Guarantee: Both icon and text are always rendered together.

### 7.3 Daily Quota Hero Card (`DailyQuotaHeroCard`)
Replaces the cluttered, dual-indicator `ProgressRing`:
- **Surface**: Pure white card with soft hairline border.
- **Header**: Compact avatar circle, surveyor name (`#252B28`), assignment pill (`Ward 42 South • TENANT-ALPHA`).
- **Progress Gauge**: Clean, single-gauge circular completion ring (72 dp diameter, 8 dp stroke width) colored `#164D40` with track in `#E6F0EB`. Inside: `72%` in 18 sp bold.
- **Accompanying Metrics**: "Daily Field Quota" (15 sp bold), "18 of 25 households completed today" (13 sp secondary text).
- **No duplicate linear bar**: The linear bar is eliminated to reduce visual redundancy.

### 7.4 Dominant Primary Button (`FieldPrimaryButton`)
- Height: 54.0 dp.
- Background: Deep Forest Green (`#164D40`).
- Text / Icon: Pure White (`#FFFFFF`), 15 sp, bold (`w700`).
- Border Radius: 28.0 dp (fully rounded pill).
- Elevation: `0 4px 12px rgba(22, 77, 64, 0.18)`.
- Active Press: Darkens smoothly to `#103D33`.

### 7.5 Secondary Outlined Action (`FieldSecondaryButton`)
- Height: 48.0 dp.
- Background: Surface Subtle (`#F0EFE9`) or Transparent.
- Border: 1.5 px solid `#E5E4DD`.
- Text / Icon: Primary Charcoal (`#252B28`), 14 sp, semi-bold (`w600`).
- Border Radius: 28.0 dp.

### 7.6 DPDP Neutral Choice Buttons (`ConsentChoiceButtons`)
- Strictly equal visual weight per Section 7.4 and DPDP Rule 7:
- Left Button (Decline): 50 dp height, outlined, 1.5 px border `#E5E4DD`, icon `Icons.close` in `#707872`, label "Do Not Record" in `#707872`.
- Right Button (Agree): 50 dp height, outlined, 1.5 px border `#E5E4DD`, icon `Icons.check_circle_outline` in `#164D40`, label "Agree and Record" in `#164D40`.
- Neither button is filled or highlighted with solid green/teal, eliminating coercive UI nudging.

### 7.7 Quick Metric Tile (`FieldMetricTile`)
Replaces `StatCard`:
- Dimensions: Equal split row (50% - 6 dp width each).
- Surface: White card (`#FFFFFF`) with 1 px `#E5E4DD` border and 16 dp radius.
- Interior:
  - Top: Icon in soft circle container (28 dp diameter, tinted background).
  - Center: Number value in 22 sp bold (`0 Pending`, `18 Ready`).
  - Bottom: Label in 12 sp muted text (`Queue Status`, `Evidence Clips`).

### 7.8 Live Waveform & Pulsating Badge (`WaveformView`)
- Active State: Pulsating recording pill in `#FAECEB` with `#B83F3A` border and text: `● RECORDING IN PROGRESS`.
- Waveform Container: Pure white card with 1 px `#E5E4DD` border.
- 32-bar amplitude visualizer rendered in `#B83F3A` (crimson) with rounded caps.
- Lite Mode Fallback: Replaces canvas painter with a static battery-saving indicator: "Capturing Audio (Lite Mode)".

---

## Section 8 — Screen-by-Screen Specifications

### 8.1 Screen 1: Surveyor Sign-In (`/login`)
- **Route**: `/login`
- **File**: `lib/features/auth/presentation/login_screen.dart`
- **Purpose**: Authenticate field surveyors and supervisors with role-based routing.
- **Layout Hierarchy**:
  1. Top Branding: Shield emblem in forest green (`#164D40`), title "Field Survey Engine" in 22 sp bold.
  2. Input Card: White surface card (`#FFFFFF`) with 16 dp padding:
     - Email text input with prefix `Icons.email_outlined`.
     - Password text input with prefix `Icons.lock_outlined` and visibility toggle.
     - Assigned Role dropdown styled with rounded 10 dp border.
  3. Action: Full-width `FieldPrimaryButton` (54 dp) labeled "Sign In".
  4. Error State: Soft red banner (`#FAECEB`) with `#B83F3A` text if credentials fail.

### 8.2 Screen 2: Field Home Dashboard (`/`)
- **Route**: `/`
- **File**: `lib/features/home/presentation/home_screen.dart`
- **Purpose**: Main operational hub for field surveyors to track quota, launch surveys, and monitor sync.
- **Layout Hierarchy**:
  1. App Bar: "Field Survey Engine" title with `ConnectivityBadge` (Online/Offline).
  2. Ambient Header / Profile Card: Clean white card showing surveyor avatar, name, tenant, and ward tag.
  3. Language Selector: Clean horizontal pill row (English, हिन्दी, मराठी). Selected item uses `#164D40` fill with white text.
  4. Quota Hero Card: Single circular gauge showing percentage (e.g. `72%`) and text `18 of 25 households completed today`.
  5. Primary CTA: `FieldPrimaryButton` (56 dp) → "Start New Household Survey" with `Icons.assignment_add`.
  6. Secondary Action: `FieldSecondaryButton` (48 dp) → "View Offline Queue Status".
  7. Quick Metric Tiles: 2-column grid showing `Queue Status` and `Evidence Clips`.
  8. Background Sync Tile: White card with cloud icon, status text ("All local surveys matched & synced"), and compact "Sync Now" button.
  9. Supervisor Banner (Conditional): Displayed only if user has supervisor role, linking to `/review`.

### 8.3 Screen 3: DPDP Consent Notice (`/consent`)
- **Route**: `/consent`
- **File**: `lib/features/consent/presentation/consent_screen.dart`
- **Purpose**: Legally compliant, neutral consent collection under India DPDP Act 2023.
- **Layout Hierarchy**:
  1. App Bar: Title "DPDP Consent Notice / संमती पत्र".
  2. Notice Container: White card (`#FFFFFF`) containing:
     - Section: Purpose / उद्देश
     - Section: Data Collected / गोळा केलेली माहिती
     - Section: Storage & Retention / साठवण व कालावधी
     - Section: Withdrawal Rights / संमती मागे घेण्याचा अधिकार
     - Footer: Data Protection Officer (DPO) contact email.
  3. Action Area: `ConsentChoiceButtons` providing strictly equal visual weight between "Do Not Record" and "Agree and Record".

### 8.4 Screen 4: Pre-Recording Checklist (`/checklist`)
- **Route**: `/checklist`
- **File**: `lib/features/recording/presentation/checklist_screen.dart`
- **Purpose**: Automated hardware diagnostics (mic, GPS, battery, storage, mock location check) before audio capture.
- **Layout Hierarchy**:
  1. Mock GPS Banner (Conditional): Alert box in `#FAECEB` if fraud detected.
  2. Sensor Verification Rows: 4 clean white cards:
     - Microphone: `Icons.mic` with checkmark.
     - Location & GPS: `Icons.location_on` with accuracy radius (e.g. `Accuracy: 4.2m`).
     - Battery Level: `Icons.battery_charging_full` (>15%).
     - Storage Space: `Icons.sd_card` (>100MB).
  3. Bottom CTA: `FieldPrimaryButton` enabled only when all diagnostic checks pass ("Proceed to Interview Recording").

### 8.5 Screen 5: Field Interview Recording (`/record`)
- **Route**: `/record`
- **File**: `lib/features/recording/presentation/recording_screen.dart`
- **Purpose**: Live audio recording of the citizen interview with real-time waveform and duration safety cap.
- **Layout Hierarchy**:
  1. Recording Indicator: Prominent, non-dismissable pill badge with red pulse.
  2. Tabular Duration Timer: High-contrast 56 sp timer (`04:32`) with `10:00` cap reminder.
  3. Real-Time Waveform: 32-bar visualizer inside a clean white card.
  4. Record Toggle Button: 80 dp circular touch control (`Icons.play_circle_fill` or `Icons.stop_circle`).
  5. Cryptographic Evidence Card (Post-recording): Displays computed SHA-256 hash in monospace font, file size, and duration.
  6. Enqueue Button: `FieldPrimaryButton` labeled "Save & Enqueue Survey", transitioning item to offline queue.

### 8.6 Screen 6: Offline Sync Queue (`/queue`)
- **Route**: `/queue`
- **File**: `lib/features/queue/presentation/queue_screen.dart`
- **Purpose**: Inspect pending local surveys, upload states, and retryable errors.
- **Layout Hierarchy**:
  1. Header Summary: Total surveys in queue, pending sync count, and manual "Sync All" trigger.
  2. Survey List: White surface cards with semantic status indicators:
     - `QUEUED`: Amber clock icon with "Waiting for Wi-Fi/4G".
     - `UPLOADING`: Blue progress indicator with byte count.
     - `PROCESSED`: Emerald checkmark icon with timestamp.
     - `FAILED_RETRYABLE`: Amber refresh icon with "Tap to retry".
  3. Empty State: Warm off-white canvas with check illustration: "All surveys synchronized with cloud".

### 8.7 Screen 7: Survey Evidence Results (`/evidence`)
- **Route**: `/evidence`
- **File**: `lib/features/evidence/presentation/evidence_results_screen.dart`
- **Purpose**: Audio playback and AI segment inspection with immutable access logging.
- **Layout Hierarchy**:
  1. Legend Filter Bar: Compact chips for Relevant Issue (Emerald), Off-Topic (Red), Uncertain (Amber).
  2. Segment Cards: White cards with:
     - Header: Topic tag, offset range (`1.2s - 4.8s`), relevance chip, sentiment icon.
     - Transcript Box: Quoted evidence statement in italicized charcoal text.
     - Footer: Confidence percentage pill and "Play Clip" audio button.
  3. Access Logs Sheet Trigger: AppBar action opening the immutable playback audit trail.

### 8.8 Screen 8: Supervisor Review Queue (`/review`)
- **Route**: `/review`
- **File**: `lib/features/review/presentation/supervisor_review_screen.dart`
- **Purpose**: Role-guarded queue for supervisors to audit low-confidence surveys and record corrections.
- **Layout Hierarchy**:
  1. Item Cards: White cards highlighting low-confidence (<70%) or flagged surveys.
  2. Risk Indicators: Prominent fraud risk tags (e.g. `FRAUD RISK: RAPID_DISPATCH`).
  3. Action: "Review & Correct" button opening mandatory audit reason dialog.
  4. History Action: AppBar button opening the complete supervisor correction audit trail.

### 8.9 Screen 9: Settings & Privacy (`/settings`)
- **Route**: `/settings`
- **File**: `lib/features/settings/presentation/settings_screen.dart`
- **Purpose**: Device profile configuration, interface language, role switching, and DPDP consent withdrawal.
- **Layout Hierarchy**:
  1. Profile Summary Card: White card with user avatar, name, email, tenant, and role.
  2. Performance Section: SwitchListTile for **Lite Mode (2GB RAM Profile)**.
  3. Preferences Section: Language selector (English, हिन्दी, मराठी) and Pilot Role Switcher.
  4. Compliance Section: **Citizen Consent Withdrawal** button opening the right-to-be-forgotten modal.
  5. Sign Out Action: Outlined red button (`#B83F3A`) at the bottom.

---

## Section 9 — State and Feedback Design

```
  ┌─────────────────────────────────────────────────────────────┐
  │                 FEEDBACK & STATE STANDARDS                  │
  ├─────────────────────────────────────────────────────────────┤
  │ [Loading]     Pulsing skeleton loader in #F0EFE9            │
  │ [Empty]       Clean line illustration + reassuring caption  │
  │ [Success]     Emerald snackbar with checkmark (2.5s)        │
  │ [Error]       Crimson alert card with specific retry action │
  │ [Offline]     Amber banner: "Offline. Surveys saving local" │
  │ [Syncing]     Subtle rotating indicator in header           │
  └─────────────────────────────────────────────────────────────┘
```

1. **Loading Skeletons**: Full-screen spinners are banned for card lists. Reusable `FieldSkeletonCard` components animate a soft opacity wave across `#F0EFE9` surfaces.
2. **Empty States**: Centered 48 dp line icon in `#919791`, followed by a 15 sp bold title and 13 sp explanatory text.
3. **Transient Feedback (SnackBars)**: 
   - Floating SnackBar with 12 dp border radius.
   - Background: Dark charcoal (`#252B28`) with white text.
   - Left Icon: Colored by state (Emerald for success, Amber for warning, Crimson for error).
4. **Offline Feedback**: Persistent non-blocking banner at top of queue screen. No modal popups for loss of network.

---

## Section 10 — Form and Survey Interaction Patterns

1. **Input Visuals**:
   - Background: Pure White (`#FFFFFF`).
   - Border: 1 px solid `#E5E4DD` (unfocused), 2 px solid `#164D40` (focused).
   - Label: Floating label in `#707872`, shifting to `#164D40` when focused.
   - Corner Radius: 10 dp.
2. **Inline Validation**:
   - Error border: 1.5 px solid `#B83F3A`.
   - Error text appears directly below field with an `Icons.error_outline` micro-icon.
3. **Keyboard Resilience**:
   - All forms wrap in `SingleChildScrollView` with `keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag`.
   - Primary action buttons remain accessible via `bottomNavigationBar` or fixed bottom padding that respects `MediaQuery.viewInsetsOf(context).bottom`.

---

## Section 11 — Offline-First Experience

1. **Clear Storage State Semantics**:
   - Locally Saved ≠ Cloud Uploaded.
   - UI explicitly labels items: "Saved to Device (Encrypted SQLite)" until HTTP 201 is received from backend.
2. **Queue Item State Badges**:
   - `RECORDED`: Grey badge `Icons.save_alt` ("Locally Stored").
   - `QUEUED`: Amber badge `Icons.schedule` ("Queued for Sync").
   - `UPLOADING`: Blue badge `Icons.cloud_upload` ("Uploading Audio...").
   - `PROCESSED`: Emerald badge `Icons.check_circle` ("Synced & Verified").
   - `FAILED_RETRYABLE`: Orange badge `Icons.replay` ("Retry in Queue").
   - `FAILED_NEEDS_ATTENTION`: Red badge `Icons.error` ("Action Required").
3. **Background Sync Feedback**:
   - Sync progress is reflected in the Home screen sync card without interrupting active survey creation.

---

## Section 12 — Accessibility and Responsive Behavior

1. **Contrast Standards**:
   - Text against Canvas: 11.8:1 (exceeds WCAG AAA standard of 7:1).
   - Secondary text against Canvas: 4.6:1 (meets WCAG AA standard of 4.5:1).
   - Interactive button against canvas: 7.9:1 (meets WCAG AAA).
2. **Touch Targets**:
   - Minimum bounding box of 48×48 dp for all interactive elements.
3. **Font Scaling (200% Guarantee)**:
   - All cards use auto-wrapping columns and `FittedBox` on numeric metrics to prevent `RenderFlex` overflow errors when text scaling reaches 2.0x.
4. **TalkBack & VoiceOver Semantics**:
   - All icon-only buttons include explicit `tooltip` and `Semantics(label: ...)` properties.
   - State indicators announce both text and status (e.g., `Semantics(label: "Connection status: Online with 4G network")`).

---

## Section 13 — Motion and Interaction Principles

1. **Duration Tokens**:
   - `AppMotion.fast` = 120 ms (Button press feedback, chip toggle).
   - `AppMotion.base` = 220 ms (Card expansion, modal sheet slide).
   - `AppMotion.slow` = 360 ms (Screen transition, drawer open).
2. **Lite Mode Guardrails**:
   - When `liteModeProvider` is `true`, high-frequency ticking animations (e.g. ambient gradient drifting, live audio waveform canvas painter) are deactivated to save CPU cycles and battery on 2 GB RAM hardware.
3. **Reduced Motion Compliance**:
   - Honors `MediaQuery.disableAnimationsOf(context)` globally.

---

## Section 14 — Design Anti-Patterns (Strictly Prohibited)

1. **No Dark Theme Leakage**: Do not leave dark green backgrounds (`#0B1412` or `#14211E`) on secondary screens or dialogs. The entire app must adhere to the warm off-white palette.
2. **No Coercive Consent UI**: Never render the affirmative consent button in solid green while leaving the decline button muted. Both must remain equal-weight outlined controls.
3. **No Arbitrary Colors or Hardcoded Spacing**: Never use raw Flutter colors (e.g. `Colors.teal`, `Colors.green`, `Colors.blue`) or magic numbers like `17.5` padding. Use `AppColors` and `AppSpacing` exclusively.
4. **No Glassmorphism or Heavy Dropshadows**: Do not apply blurred backdrop filters or heavy black drop shadows. Use 1 px borders (`#E5E4DD`) and soft 4% shadows.
5. **No Redundant Progress Gauges**: Do not stack circular and linear progress indicators in the same card.
6. **No Fake / Static Mockups**: Every UI element must bind to real Riverpod state and existing SQLite repositories.

---

## Section 15 — Implementation Mapping

| Target Redesign Component | Existing File | Proposed Action |
|---|---|---|
| `AppColors`, `AppSpacing`, `AppRadii` | `mobile/lib/core/design/tokens.dart` | Refactor with warm off-white, forest green, and semantic tokens. |
| `AppTheme` & `FieldSemanticColors` | `mobile/lib/core/design/theme.dart` | Update light theme with warm canvas, card borders, and M3 styling. |
| `AppScaffoldShell` & `NavigationBar` | `mobile/lib/app/router.dart` | Replace dark nav bar with minimal white floating/docked nav bar. |
| `HomeScreen` | `mobile/lib/features/home/presentation/home_screen.dart` | Refactor dashboard: single quota gauge, high-contrast hero CTA. |
| `LoginScreen` | `mobile/lib/features/auth/presentation/login_screen.dart` | Style with warm canvas, white card container, and `FieldPrimaryButton`. |
| `ConsentScreen` & `ConsentChoiceButtons` | `mobile/lib/features/consent/presentation/consent_screen.dart` | Standardize card padding and equal-weight DPDP outlined buttons. |
| `ChecklistScreen` | `mobile/lib/features/recording/presentation/checklist_screen.dart` | Replace generic list tiles with refined sensor diagnostic cards. |
| `RecordingScreen` | `mobile/lib/features/recording/presentation/recording_screen.dart` | Clean white card for waveform, high-contrast timer, distinct SHA-256 card. |
| `QueueScreen` | `mobile/lib/features/queue/presentation/queue_screen.dart` | Refactor survey list items into clean white surface cards with semantic pills. |
| `SurveyResultsViewScreen` | `mobile/lib/features/evidence/presentation/evidence_results_screen.dart` | Refactor segment cards with standardized chips and audio playback triggers. |
| `SupervisorReviewScreen` | `mobile/lib/features/review/presentation/supervisor_review_screen.dart` | Clean white cards, refined fraud alert tags, and standardized correction dialog. |
| `SettingsScreen` | `mobile/lib/features/settings/presentation/settings_screen.dart` | Refactor profile card, Lite Mode toggle card, and DPDP withdrawal dialog. |

---

## Section 16 — Acceptance Criteria

To confirm full adherence to this design specification, the refactored application must satisfy:
1. **Palette Conformance**: Every screen renders with `#F6F5F0` scaffold background and `#FFFFFF` cards. Zero dark canvas remnants remain.
2. **Navigation Legibility**: Active tab displays deep forest green icon and label with subtle indicator; inactive tabs display `#707872`.
3. **Sunlight Readability**: All body text on card surfaces achieves a contrast ratio of ≥ 7:1 against card backgrounds.
4. **DPDP Button Neutrality**: `ConsentChoiceButtons` renders both buttons with identical height (50 dp), identical outline width (1.5 px), and neutral styling.
5. **No Visual Redundancy**: Home screen quota component displays exactly one circular gauge with clear percentage text.
6. **200% Font Scale Safety**: All screens pass text-scale factor tests at 2.0x without throwing `RenderFlex` overflow errors.
7. **Lite Mode Performance**: Toggling Lite Mode disables ambient looping shaders and replaces the live waveform with static text.
8. **Test Suite Integrity**: All 23+ existing tests in `mobile/test/` continue to pass without error.

