# Mobile Refactor & Modernization Plan (Phase 0)

**Application**: Field Survey Engine (`field_survey_app`)  
**Scope**: Complete Architecture Refactor, Feature-First Layering, Hardware Integration, and Modern Material 3 Redesign  
**Target Architecture**: Feature-First Clean Architecture with Flutter Riverpod, Drift SQLite, and GoRouter

---

## 1. Proposed Folder Layout

```
mobile/lib/
├── main_dev.dart                  # Development flavor entrypoint
├── main_staging.dart              # Staging flavor entrypoint
├── main_prod.dart                 # Production release entrypoint
├── app/
│   ├── app.dart                   # Root MaterialApp.router with theme & l10n wiring
│   ├── router.dart                # Centralized GoRouter with shell route & role guards
│   └── observers.dart             # Route and lifecycle observers
├── core/
│   ├── design/                    # Field Design System (Section 5)
│   │   ├── tokens.dart            # Semantic color, spacing, radius, typography tokens
│   │   ├── theme.dart             # Material 3 light, dark, and high-contrast themes
│   │   ├── motion.dart            # Duration and curve tokens (fast, base, slow, ambient)
│   │   └── components/            # Reusable atomic UI components (Section 5.7)
│   │       ├── app_scaffold.dart
│   │       ├── primary_button.dart
│   │       ├── connectivity_badge.dart
│   │       ├── sync_status_pill.dart
│   │       ├── progress_ring.dart
│   │       ├── stat_card.dart
│   │       ├── sensor_status_row.dart
│   │       ├── recording_indicator.dart
│   │       ├── waveform_view.dart
│   │       ├── timer_text.dart
│   │       ├── segment_chip.dart
│   │       └── skeleton_loader.dart
│   ├── errors/                    # App exceptions and failure mappings
│   ├── logging/                   # Redacted logger (scrubbing GPS, audio paths, PII)
│   ├── network/                   # Dio API client, auth & retry interceptors
│   ├── security/                  # Secure token storage & recent-apps screen shield
│   ├── storage/                   # Drift SQLite persistent database & DAOs
│   ├── permissions/               # Runtime permission handler service
│   ├── l10n/                      # ARB generation configs & localized delegates
│   └── utils/                     # SHA-256 hasher, formatters, audio helpers
├── features/
│   ├── auth/                      # Authentication & session management
│   │   ├── presentation/          # LoginScreen, PasswordField, AuthGuard
│   │   ├── domain/                # AuthUser, UserRole, AuthRepository interface
│   │   └── data/                  # AuthRepositoryImpl, AuthDto
│   ├── home/                      # Field Dashboard (Section 7.3)
│   │   ├── presentation/          # HomeScreen, AmbientHeader, DailyProgressCard
│   │   ├── domain/                # DashboardSummary, DailyTarget
│   │   └── data/                  # DashboardRepository
│   ├── consent/                   # DPDP Notice & Affirmative Action (Section 7.4)
│   │   ├── presentation/          # ConsentScreen, EqualWeightChoiceButtons
│   │   ├── domain/                # ConsentRecord, ConsentNotice, ConsentService
│   │   └── data/                  # ConsentStorageDao
│   ├── recording/                 # Field Interview & Audio Capture (Section 7.5, 7.6)
│   │   ├── presentation/          # PreCheckScreen, LiveRecordingScreen, ReviewSubmitScreen
│   │   ├── domain/                # AudioRecording, SensorState, RecordingService
│   │   └── data/                  # AudioFileStorage, SensorRepository
│   ├── location/                  # GPS Telemetry & Mock Detection
│   │   ├── domain/                # GpsSample, LocationFix, LocationService
│   │   └── data/                  # GeolocatorAdapter
│   ├── queue/                     # Offline Queue & Synchronization (Section 7.8)
│   │   ├── presentation/          # QueueScreen, QueueItemTile
│   │   ├── domain/                # QueueItem, QueueState, QueueStateMachine
│   │   └── data/                  # DriftQueueDao, SyncDaemonService
│   ├── evidence/                  # Evidence Clips & Playback (Section 7.9)
│   │   ├── presentation/          # SurveyResultsScreen, ClipPlayerBar
│   │   ├── domain/                # ResultSegment, EvidenceClipService
│   │   └── data/                  # SignedUrlAudioSource
│   ├── review/                    # Supervisor QA & Oversight (Section 7.10)
│   │   ├── presentation/          # SupervisorReviewScreen, CorrectionDialog
│   │   ├── domain/                # ReviewItem, AuditCorrectionEvent
│   │   └── data/                  # ReviewRepository
│   └── settings/                  # App Settings & DPDP Withdrawal (Section 7.11)
│       ├── presentation/          # SettingsScreen, WithdrawalDialog
│       └── domain/                # AppPreferences, WithdrawalRequest
└── shared/                        # Shared models, DTOs, and global constants
```

---

## 2. Refactor Phases & Gate Definitions

### Phase 1: Foundation, Layering & Wiring
- **Scope**:
  - Extract all screens out of `app.dart` into their respective feature `presentation/` folders.
  - Implement centralized GoRouter with persistent `StatefulShellRoute.indexedStack` for bottom `NavigationBar` (Home, Queue, Evidence, Settings, and role-gated Review).
  - Add auth redirect and role guards.
  - Replace `InMemorySurveyDatabase` with **Drift SQLite database** (`survey_database.dart`), implementing persistent tables for surveys and sync queue items.
  - Turn off `debugShowCheckedModeBanner: false`.
  - Add multilingual ARB localization for English, Hindi, and Marathi (`intl`).
- **Gate 1 Criteria**:
  - `flutter analyze` runs with 0 errors/warnings.
  - Router tests prove all screens are reachable by authorized roles only.
  - Unit tests prove survey queue items survive an app kill and restart via SQLite.

### Phase 2: Real Capture, Sensors & Evidence Integrity
- **Scope**:
  - Implement `SensorService`: queries `permission_handler` and `geolocator` for microphone status, GPS accuracy radius, mock-location detection, and battery percentage.
  - Implement `RecordingService`: wraps `record: ^7.1.2`, drives ticking duration timer, generates real amplitude stream for waveform visualizer, enforces 10-minute cap, and handles phone call interruptions.
  - **Consent Enforcement in Code**: `RecordingService.startRecording()` verifies that a valid `ConsentRecord` is already written to storage before turning on the microphone hardware.
  - Compute authentic SHA-256 audio file hash on completion via `crypto`.
  - Save audio into sandboxed application document directory.
  - Implement background sync daemon with exponential backoff and connectivity change listener (`connectivity_plus`).
- **Gate 2 Criteria**:
  - Recording starts only with valid consent record; fails closed if consent is absent.
  - SHA-256 computed on client matches byte-for-byte with the physical saved audio file.
  - Queue persists in airplane mode and resumes upload without duplicates upon reconnection.

### Phase 3: Field Design System & UI Rebuild
- **Scope**:
  - Implement Material 3 design system with custom `ThemeExtension`:
    - Brand Primary: Deep Teal (`#0F766E` Light / `#5EEAD4` Dark)
    - Brand Secondary: Indigo (`#4338CA` Light / `#A5B4FC` Dark)
    - Semantic Status: Relevant Green (`#15803D`), Off-Topic Red (`#B91C1C`), Uncertain Amber (`#B45309`)
    - Connectivity: Online Emerald (`#10B981`), Offline Amber (`#F59E0B`)
  - Build ambient header gradient (18–24s smooth cycle) on `HomeScreen`.
  - Fix language pills: compact chip selector without text wrapping or matra clipping.
  - Rebuild `ConsentScreen` with strictly neutral, equal-weight choice buttons.
  - Rebuild `PreCheckScreen` with animated sensor rows.
  - Rebuild `LiveRecordingScreen` with waveform, active timer, and non-dismissable pulsating recording badge.
  - Implement `Lite Mode` (disables ambient gradients, reduces motion for low-end 2GB RAM devices).
- **Gate 3 Criteria**:
  - Screenshots verified across Light/Dark modes, English/Hindi/Marathi, and 100%/200% font scaling.
  - Frame budget verified: stable 60 FPS on home and recording screens.

### Phase 4: Results, Review, Hardening & Final Pass
- **Scope**:
  - Wire `just_audio` into `SurveyResultsViewScreen` for millisecond-exact audio clip playback.
  - Wire `SupervisorReviewScreen` to backend audit endpoints with mandatory correction reasons.
  - Add TalkBack semantics labels and verified 48+ dp touch targets.
  - Golden snapshot tests across themes and languages.
- **Gate 4 Criteria**:
  - All test suites passing (unit, widget, golden).
  - Clean TalkBack walkthrough of the survey flow.
  - Zero PII in application log output.

---

## 3. Immediate Next Step (Gate 0 Approval)

Per Ground Rule 11, **all Phase 0 actions are strictly read-only report generation**. No production code files have been altered. 

Upon receiving user approval for Gate 0, execution will commence on **Phase 1: Foundation and Wiring**.

