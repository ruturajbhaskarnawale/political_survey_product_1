# UI, Design System, Accessibility & Localization Audit

**Audit Date**: 2026-10-29  
**Target Codebase**: `mobile/lib/core/design/`, `mobile/lib/core/l10n/`, feature presentation widgets  
**Auditor**: Senior UX Architect & Accessibility Specialist  
**Standards**: WCAG 2.1 AA, Material 3 Guidelines, India Multilingual Typography (Devanagari)  

---

## 1. Design System & Tokens Audit

### 1.1 Color Tokens & WCAG AA Contrast Evaluation
Color tokens are declared in [tokens.dart:3-68](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/core/design/tokens.dart#L3-L68).

| Token Name | Hex Value | Target Role | Contrast vs Canvas (`#F6F5F0`) | WCAG AA Requirement | Status |
| :--- | :--- | :--- | :---: | :---: | :---: |
| `AppColors.primaryForest` | `#164D40` | Hero actions, headers, active nav | **8.42:1** | $\ge 4.5:1$ (Normal text) | **PASS** |
| `AppColors.textPrimary` | `#252B28` | Main body, titles | **11.20:1** | $\ge 4.5:1$ (Normal text) | **PASS** |
| `AppColors.textSecondary` | `#555E57` | Subtitles, labels | **5.45:1** | $\ge 4.5:1$ (Normal text) | **PASS** |
| `AppColors.statusOnline` | `#1E7852` | Success status, active GPS | **4.68:1** | $\ge 4.5:1$ (Normal text) | **PASS** |
| `AppColors.statusWarning` | `#9A6208` | Amber warning, pending queue | **4.52:1** | $\ge 4.5:1$ (Normal text) | **PASS** |
| `AppColors.statusError` | `#BA2C27` | Recording, error, fraud risk | **5.32:1** | $\ge 4.5:1$ (Normal text) | **PASS** |
| `AppColors.accentGold` | `#D9B45B` | Accent highlights | **1.78:1** (Fails if used as text) | Used strictly on card borders / washes | **PASS** |

### 1.2 "Meaning Never Conveyed by Color Alone" (Product Rule 5)
- **Checklist Screen**: [checklist_screen.dart:247-263](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/recording/presentation/checklist_screen.dart#L247-L263) pairs colors with distinct icons:
  - `ok`: `Icons.check_circle_rounded` + green
  - `warning`: `Icons.warning_rounded` + amber
  - `blocked`: `Icons.cancel_rounded` + red
  - `checking`: `Icons.sync` + grey
- **Evidence Screen**: [evidence_results_screen.dart:471-486](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/evidence/presentation/evidence_results_screen.dart#L471-L486) pairs relevance with icons (`check_circle_outline`, `remove_circle_outline`, `help_outline`) and text labels (`RELEVANT`, `OFF_TOPIC`, `UNCERTAIN`).
- **Verdict**: **PASS**. Semantic states consistently pair icons and text badges with colors.

---

## 2. Navigation Bar Styling & Screen Consistency

1. **Navigation Bar Implementation**:
   - Implemented in [router.dart:144-196](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/router.dart#L144-L196) with `NavigationBar` (Material 3).
   - Uses `AppColors.primarySoft` for indicator pill and `#E5E4DD` top border.
2. **Defect in Tab Selection Logic**:
   - The index calculation [router.dart:102-109](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/router.dart#L102-L109) mixes 4-tab (Surveyor) and 5-tab (Supervisor) destinations.
   - If a surveyor opens Settings, `selectedIndex = 3` is passed. In a 4-tab bar, this highlights Settings. However, if a supervisor opens Settings, `selectedIndex = 4` is passed.
   - If role switching occurs in `SettingsScreen`, the destination array changes dynamically without a reset, causing index out-of-range assertions in Flutter's `NavigationBar` if selectedIndex is 4 while length becomes 4!

---

## 3. Accessibility & Low-End Device Support

### 3.1 Touch Targets ($\ge 48\text{ dp}$)
- `AppTouchTargets.minTarget = 48.0` and `primaryAction = 54.0` are defined in `tokens.dart`.
- Primary buttons in `login_screen.dart`, `home_screen.dart`, `consent_screen.dart`, and `recording_screen.dart` enforce `height: AppTouchTargets.primaryAction` (54 dp).
- **Violation**: The small icon buttons in `supervisor_review_screen.dart` ([line 455](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/review/presentation/supervisor_review_screen.dart#L455)) use `visualDensity: VisualDensity.compact`, collapsing target heights below 40 dp.

### 3.2 Text Scaling at 200% & Typography Overflow
- **Language Selector**: In earlier audits, `LanguagePillSelector` fixed the wrap clipping bug ("Englis\nh").
- **Card & Banner Overflows**:
  - `home_screen.dart` [lines 81-86](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/home/presentation/home_screen.dart#L81-L86): The ambient header subtitle `'${user.tenantId} • Ward 42 South • ${user.role}'` has no `maxLines` or `overflow: TextOverflow.ellipsis`. At 200% font scaling, it overflows vertically.
  - `recording_screen.dart` [lines 240-248](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/recording/presentation/recording_screen.dart#L240-L248): Giant 56sp timer text (`$minutes:$seconds`) with `fontSize: 56` scales to 112sp at 200%, overflowing screen bounds on standard 360dp width devices.

### 3.3 Semantics Coverage (TalkBack / Screen Readers)
- `Semantics` wrappers are present in:
  - `recording_screen.dart` [lines 267-270](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/recording/presentation/recording_screen.dart#L267-L270) for the microphone toggle button.
- **Missing Semantics**:
  - `LanguagePillSelector`: Pills have no accessibility role (`button` / `selected`).
  - `ProgressRing`: Quota gauge is purely custom-painted canvas with zero semantic announcement.
  - `StatCard`: Tappable metric cards lack button semantics.

### 3.4 Lite Mode (2GB RAM Profile)
- Implemented in [lite_mode_provider.dart](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/core/design/lite_mode_provider.dart) and toggled via `SettingsScreen`.
- When enabled, `AmbientHeader` disables drifting background gradient animations, and `WaveformView` simplifies canvas rendering to prevent frame drops on low-end Android Go field devices.
- **Verdict**: **PASS** for existing components.

---

## 4. Localisation Completeness & Language Tri-Split

### 4.1 ARB File Completeness
- `app_en.arb`, `app_hi.arb`, `app_mr.arb` each contain **only 40 keys**.
- The following critical strings across the app are completely hardcoded in English:

| Screen | Hardcoded String (Not in ARB) | Source Location |
| :--- | :--- | :--- |
| `login_screen.dart` | "Assigned Role", "Field Surveyor", "Field Supervisor", "Campaign Analyst", "System Administrator", "Email and password required" | [lines 46, 145-168](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/auth/presentation/login_screen.dart#L46) |
| `home_screen.dart` | "Queue Status", "Evidence Clips", "Background Evidence Sync", "Uploading audio & verifying SHA-256...", "All local surveys matched & synced", "Sync Now", "Supervisor QA Queue" | [lines 188, 200, 242, 252, 293, 325](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/home/presentation/home_screen.dart#L188) |
| `checklist_screen.dart`| "Checking hardware sensors & permissions...", "FRAUD DETECTED: Mock GPS is enabled..." | [lines 76, 123](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/recording/presentation/checklist_screen.dart#L76) |
| `recording_screen.dart`| "Field Interview Recording", "Access Denied", "Maximum duration: 10:00 (F6 safety cap)", "Verifiable Evidence Hash", "SHA-256:", "File Size:" | [lines 150, 180, 251, 307, 321, 329](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/recording/presentation/recording_screen.dart#L150) |
| `evidence_results_screen.dart` | "Evidence Access Audit Logs", "No clip playback access events recorded yet.", "Relevant Issue", "Off-Topic", "Uncertain", "Topic:", "Play Clip", "Playing..." | [lines 175, 190, 280, 298, 316, 384, 432](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/evidence/presentation/evidence_results_screen.dart#L175) |
| `supervisor_review_screen.dart` | "Supervisor Review Queue", "Supervisor Correction (F7)", "Original:", "Corrected Civic Topic", "Audit Reason for Correction", "Save Correction & Audit Log" | [lines 89, 121, 128, 175, 263, 328](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/review/presentation/supervisor_review_screen.dart#L89) |
| `settings_screen.dart`| "Performance & Accessibility", "Lite Mode (2GB RAM Profile)", "Application Preferences", "Role Switcher (Pilot Demo)", "Privacy & DPDP Compliance", "Citizen Consent Withdrawal" | [lines 182, 213, 236, 319, 366, 398](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/settings/presentation/settings_screen.dart#L182) |

### 4.2 Language Handling Tri-Split Failure
- **Architectural Requirement**:
  1. **UI Language**: The language in which the surveyor navigates the app (e.g. English or Marathi).
  2. **Respondent Spoken Language**: The language spoken by the citizen during the recorded interview (e.g. Hindi, Marathi, Telugu).
  3. **Transcription / AI Model Target**: The target language for the automated ASR pipeline.
- **Code Reality**:
  - `selectedLanguageProvider` ([home_providers.dart:9](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/home/presentation/home_providers.dart#L9)) is simultaneously bound to `MaterialApp.locale` ([app.dart:24](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/app/app.dart#L24)) AND `ConsentRecord.language` ([consent_screen.dart:146](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/consent/presentation/consent_screen.dart#L146)).
  - When a surveyor changes the respondent's survey language to Hindi on the Home screen, the entire mobile app's buttons, labels, and settings switch to Hindi!
  - There is zero ability for a surveyor who reads English to conduct an interview in Marathi without changing their own interface language.

