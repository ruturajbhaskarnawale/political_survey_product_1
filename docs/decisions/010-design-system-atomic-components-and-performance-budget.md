# ADR 010: Field-First Design System, Atomic Components, and 60 FPS Performance Budget

- **Status**: Accepted
- **Date**: 2026-10-29
- **Deciders**: Lead Flutter Architect, Principal Product Designer

## Context
In Phase 3, the legacy prototype UI exhibited critical usability, accessibility, and visual defects:
1. **Broken Language Selector**: The native language selector forced "English" to wrap awkwardly ("Englis\nh"), causing layout jitter and visual amateurism.
2. **Missing Field Polish & Hierarchy**: No clear progress visualization for daily surveyor quotas, low contrast in sunlight, and lack of subtle ambient depth.
3. **Unequal Consent Buttons**: Under DPDP and Rule 7, consent screens must maintain strictly equal visual weight (no primary filled accent nudging respondent agreements).
4. **Hardware Performance on 2 GB Devices**: High-frequency animations (audio waveforms, looping headers) must not exhaust GPU/CPU cycles on low-end hardware.

## Decisions

1. **Atomic Component Library (`lib/core/design/components/`)**:
   - `LanguagePillSelector`: Horizontally scrollable anti-wrap pill chips with animated state transitions for English, हिन्दी (Hindi), and मराठी (Marathi).
   - `ConsentChoiceButtons`: Strictly balanced side-by-side outlined buttons with identical 52 dp height, border width, and neutral styling to comply with DPDP and Rule 7.
   - `DailyProgressRing`: Dual-mode circular & linear completion gauge tracking household quota against daily campaign targets.
   - `WaveformView`: Real-time reactive 32-bar amplitude visualizer isolated within a `RepaintBoundary`.
   - `ConnectivityBadge`: Dual indicator pairing emerald/amber colors with explicit icon and text (`Online (4G)` / `Offline (Queued)`), fulfilling Rule 6.
   - `StatCard`: High-contrast, fitted metric cards that scale gracefully up to 200% font scaling without layout overflow.

2. **Ambient Motion with Strict Performance Guardrails**:
   - `AmbientHeader`: Employs a single 20-second drifting gradient loop isolated inside a `RepaintBoundary` to prevent re-layout passes across the screen tree.
   - **Lite Mode & Reduced Motion**: Automatically degrades ambient gradient drift to a static low-contrast gradient, and replaces real-time waveform calculations with a low-power static status indicator.
   - Ticking animation controllers cease execution in headless testing and when Lite Mode is toggled.

3. **Material 3 Semantic Token System (`ThemeExtension`)**:
   - Standardized `AppColors` and semantic tokens: Deep Teal (`#0F766E`), Indigo (`#4338CA`), Relevant Green (`#15803D`), Off-topic Red (`#B91C1C`), Uncertain Amber (`#B45309`), Online Emerald (`#10B981`), Offline Amber (`#F59E0B`), Recording Red (`#DC2626`).
   - Ensures strict 4.5:1+ contrast ratios for sunlight readability.
   - Guaranteed minimum 48x48 dp touch targets (`AppTouchTargets.minTarget`).

## Verification
- `test/phase3_ui_redesign_test.dart`:
  - 1. Verified `LanguagePillSelector` renders all 3 languages without text wrapping.
  - 2. Verified `ConsentChoiceButtons` enforces equal visual weight.
  - 3. Verified `DailyProgressRing` formats ratio and daily quota correctly.
  - 4. Verified `WaveformView` animates in standard mode and degrades to static in Lite Mode.
  - 5. Verified `ConnectivityBadge` pairs color with icon and text.
  - 6. Verified 200% font scale renders without RenderFlex overflow.
- `flutter test`: 23/23 tests passing.
- `flutter analyze`: 0 issues found.

