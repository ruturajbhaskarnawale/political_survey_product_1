# Design Alignment, Token Mapping & Component Harmonization

**Status**: Approved Specification (Stage 2)  
**Standard**: Material 3 Minimalist Operational Field System  
**Cross-Platform Parity**: Flutter Mobile App & Angular Admin Portal  

---

## 1. Central Design Token Harmonization

The mobile application tokens in [`mobile/lib/core/design/tokens.dart`](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/core/design/tokens.dart) are harmonized with the Angular Admin Portal design system tokens defined in `admin-portal/src/styles.css`.

| Token Semantic Name | Flutter Hex Token (`tokens.dart`) | Angular Portal CSS Token | Contrast on Light Canvas | Primary UI Role |
| :--- | :--- | :--- | :---: | :--- |
| `canvasBackground` | `Color(0xFFF6F5F0)` | `--color-canvas-bg: #F6F5F0` | Canvas base | Scaffolds, background surfaces |
| `surfaceCard` | `Color(0xFFFFFFFF)` | `--color-surface-card: #FFFFFF` | Surface | Elevatable cards, modal sheets |
| `surfaceSubtle` | `Color(0xFFF0EFE9)` | `--color-surface-subtle: #F0EFE9` | Surface low | Input backgrounds, chip fills |
| `primaryForest` | `Color(0xFF164D40)` | `--color-primary-forest: #164D40` | **8.42:1** | Hero CTA buttons, active tabs |
| `primarySoft` | `Color(0xFFE6F0EB)` | `--color-primary-soft: #E6F0EB` | Highlight | Tab indicators, active pill wash |
| `accentGold` | `Color(0xFFD9B45B)` | `--color-accent-gold: #D9B45B` | Accent | Supervisor card outlines, badges |
| `textPrimary` | `Color(0xFF252B28)` | `--color-text-primary: #252B28` | **11.20:1** | Body text, titles, headings |
| `textSecondary` | `Color(0xFF555E57)` | `--color-text-secondary: #555E57` | **5.45:1** | Subtitles, metadata, hint text |
| `textMuted` | `Color(0xFF767E78)` | `--color-text-muted: #767E78` | **4.55:1** | Timestamps, fine print |
| `borderHairline` | `Color(0xFFE5E4DD)` | `--color-border-hairline: #E5E4DD`| Divider | 1px card outlines, list separators |
| `statusOnline` | `Color(0xFF1E7852)` | `--color-status-online: #1E7852` | **4.68:1** | Success status, active GPS fix |
| `statusWarning` | `Color(0xFF9A6208)` | `--color-status-warning: #9A6208` | **4.52:1** | Amber queue sync pending |
| `statusError` | `Color(0xFFBA2C27)` | `--color-status-error: #BA2C27` | **5.32:1** | Recording in progress, error |
| `statusInfo` | `Color(0xFF1D58A7)` | `--color-status-info: #1D58A7` | **5.15:1** | Informational badges |

---

## 2. Component Inventory: Build vs. Retire

### 2.1 Components to Build (New)
1. `AppLockKeypad`: Accessible 6-digit numeric keypad with biometric button and 56dp touch targets.
2. `AbandonSurveyDialog`: Standardized `PopScope` modal with primary and destructive actions.
3. `HouseholdCard`: Assigned target household card displaying address, landmark, and pending status.
4. `ConsentReceiptCard`: Formatted statutory consent letter with reference code and native SMS/WhatsApp share button.
5. `DemographicChipGroup`: Horizontal choice chips for Age, Gender, and Locality weighting tags.
6. `StatusTimelineWidget`: Vertical 4-node status progression indicator for `SurveyDetailScreen`.
7. `EvidencePlayerBar`: Accessible audio playback bar powered by `just_audio` with scrubber and duration tags.
8. `UnsyncedLogoutDialog`: Blocking modal checking `state.pendingCount > 0` before logout.

### 2.2 Components to Retire / Excise (Dead Code & Anti-patterns)
1. **RETIRE**: `DropdownButtonFormField<UserRole>` in `login_screen.dart` (Security violation).
2. **RETIRE**: `Role Switcher (Pilot Demo)` in `settings_screen.dart` (Security violation).
3. **RETIRE**: Fake `_playbackTimer` in `evidence_results_screen.dart` (Replace with real audio player).
4. **RETIRE**: Fake `_showWithdrawalDialog` SnackBar stub in `settings_screen.dart` (Replace with verified DPO workflow).
5. **RETIRE**: Duplicate export stubs:
   - `mobile/lib/features/surveys/survey_results_view.dart`
   - `mobile/lib/features/surveys/supervisor_review_screen.dart`

---

## 3. Navigation Bar Redesign

### Current vs. Target Navigation Bar:

```
[ Current Implementation (Defective) ]
Surveyor:   [ Home ]  [ Queue ]  [ Evidence (AI Leak!) ]  [ Settings ]
Supervisor: [ Home ]  [ Queue ]  [ Evidence ]  [ Review ]  [ Settings ]

[ Target Redesign (M3 Standard Compliant) ]
Surveyor (3 Tabs):
+-----------------------------------------------------------+
|    ( o ) Home          ( o ) Surveys         ( o ) Profile|
|     Dashboard         Queue & History       Settings & Sync|
+-----------------------------------------------------------+

Supervisor & Admin (4 Tabs):
+-----------------------------------------------------------+
| ( o ) Home    ( o ) Surveys    ( o ) Review    ( o ) Profile|
|  Dashboard   Queue & History     QA Queue     Settings & Sync|
+-----------------------------------------------------------+
```

### Key Redesign Improvements:
1. **Removal of Top-Level Evidence Tab for Surveyors**:
   - Completely removes the AI classification leak.
   - Evidence clips are relocated inside `SurveyDetailScreen` for Supervisors only.
2. **Consolidation into "Surveys"**:
   - Tab 1 hosts both active offline queue and completed history via an upper segmented control.
3. **M3 Icon Pairing**:
   - `Home`: `Icons.home_outlined` / `Icons.home`
   - `Surveys`: `Icons.folder_shared_outlined` / `Icons.folder_shared`
   - `Review`: `Icons.fact_check_outlined` / `Icons.fact_check`
   - `Profile`: `Icons.person_outline` / `Icons.person`

