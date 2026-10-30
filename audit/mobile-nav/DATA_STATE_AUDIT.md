# Data, State, Recording & Sensors Audit

**Audit Date**: 2026-10-29  
**Target Codebase**: `mobile/lib/core/database/`, `mobile/lib/features/recording/`, `mobile/lib/features/location/`, `mobile/lib/features/queue/`  
**Auditor**: Senior Flutter Engineer & Security Reviewer  

---

## 1. Database Implementation & Storage Layer

### 1.1 In-Memory vs. Persistent SQLite
- **Architecture Claim**: Production app uses a robust, persistent SQLite database that survives app kills, restarts, and power loss.
- **Code Inspection**:
  - [database_provider.dart:5-10](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/core/database/database_provider.dart#L5-L10):
    ```dart
    final databaseProvider = Provider<SurveyDatabase>((ref) {
      // Production SQLite-backed survey database instance
      final db = SqliteSurveyDatabase.inMemory();
      ref.onDispose(() => db.close());
      return db;
    });
    ```
  - [sqlite_survey_database.dart:18-23](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/core/database/sqlite_survey_database.dart#L18-L23):
    ```dart
    factory SqliteSurveyDatabase.inMemory() {
      return SqliteSurveyDatabase(sqlite.sqlite3.openInMemory());
    }

    factory SqliteSurveyDatabase.openFile(String path) {
      return SqliteSurveyDatabase(sqlite.sqlite3.open(path));
    }
    ```
- **Audit Verdict: CRITICAL ARCHITECTURAL DEFECT**:
  - `databaseProvider` directly instantiates `SqliteSurveyDatabase.inMemory()`.
  - While `sqlite_persistence_kill_recovery_test.dart` passes by manually invoking `SqliteSurveyDatabase.openFile(tempDbFile.path)`, the **live running app uses volatile RAM storage**.
  - Any app process kill, crash, or reboot immediately and irreversibly wipes the entire survey queue, access logs, and supervisor corrections.

---

### 1.2 Database Encryption (SQLCipher)
- **Security Requirement**: Client data at rest (audio metadata, GPS samples, respondent identifiers, consent notices) must be encrypted using 256-bit AES / SQLCipher.
- **Code Inspection**:
  - `pubspec.yaml`: Declares `sqlite3: ^3.5.2` and `sqlite3_flutter_libs: ^0.6.0+eol`.
  - Does NOT include `sqlcipher_flutter_libs` or SQLCipher passphrase configuration (`PRAGMA key`).
- **Audit Verdict: CRITICAL**:
  - Zero database encryption at rest. If the database were written to disk, it would be plain unencrypted SQLite accessible via standard root/file extraction.

---

### 1.3 Drift ORM vs. Direct SQLite Driver
- `pubspec.yaml` declares `drift: ^2.35.3`, `drift_dev: ^2.35.2`, `build_runner: ^2.17.1`.
- However, Drift is completely unused in `lib/`. Instead, raw `sqlite3` execute/select statements with manual string mapping are used in `SqliteSurveyDatabase` ([sqlite_survey_database.dart:79-114](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/core/database/sqlite_survey_database.dart#L79-L114)).

---

## 2. Queue State Machine & Transitions

### 2.1 State Enum vs. Implemented Transitions
In [queue_models.dart:1-126](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/queue/queue_models.dart#L1-L126):

```
Enum QueueState:
  draft, recorded, queued, uploading, uploaded, processing,
  processed, failedRetryable, failedNeedsAttention, withdrawn, purged
```

Transition Matrix Evaluation:
- `draft` → `recorded`: Implemented.
- `recorded` → `queued`: Implemented.
- `queued` → `uploading` / `failedRetryable`: Implemented.
- `uploading` → `uploaded` / `failedRetryable`: Implemented.
- `uploaded` → `processing`: Implemented.
- `processing` → `processed` / `failedNeedsAttention`: Implemented.
- `failedRetryable` → `queued`: Implemented.
- `*` → `withdrawn` / `purged`: Implemented.

### 2.2 Gaps in State Machine Usage:
1. **Draft State Is Never Persisted**: Surveys jump directly from RAM to `RECORDED` / `QUEUED` when saving ([recording_screen.dart:131-132](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/recording/presentation/recording_screen.dart#L131-L132)). If an interview is interrupted, no `DRAFT` record exists to resume.
2. **`failedNeedsAttention` Has No Resolution UI**: When an upload fails fatally, the queue displays an error icon ([queue_screen.dart:206-211](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/queue/presentation/queue_screen.dart#L206-L211)), but has zero buttons or actions to re-authenticate or re-hash audio.

---

## 3. Provider Architecture & Riverpod 3.x Usage

1. **Riverpod Version**:
   - `flutter_riverpod: ^3.4.3` is used.
   - Code correctly uses `Notifier` and `NotifierProvider` classes (`AuthNotifier`, `SyncDaemonService`, `ActiveSurveyIdNotifier`, `LanguageNotifier`).
2. **Provider Scope & Anti-Patterns**:
   - `routerProvider = Provider<GoRouter>((ref) { ... ref.watch(authProvider) ... })`: Re-creates `GoRouter` on every auth change.
   - `(context as Element).markNeedsBuild()` in [queue_screen.dart:26](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/queue/presentation/queue_screen.dart#L26): Anti-pattern for triggering rebuilds instead of watching Riverpod state streams.
3. **Audit Log Storage & Sync**:
   - SQLite tables `evidence_access_logs` and `audit_events` exist ([sqlite_survey_database.dart:50-74](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/core/database/sqlite_survey_database.dart#L50-L74)).
   - **Critical Sync Gap**: There is **no upload daemon or sync endpoint** for access logs or audit events! They accumulate in local database and are never uploaded to the centralized backend oversight service.

---

## 4. Recording & Hardware Sensors Audit

### 4.1 Audio Recorder Implementation
- **Hardware Integration**:
  - Uses `record: ^7.1.2` (`AudioRecorder`).
  - Records single-channel 16kHz WAV (`RecordConfig(encoder: AudioEncoder.wav, sampleRate: 16000, numChannels: 1)`) ([recording_service.dart:91-96](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/recording/domain/recording_service.dart#L91-L96)).
  - Saves file inside sandboxed directory `${dir.path}/audio/$surveyId.wav` ([lines 77-82](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/recording/domain/recording_service.dart#L77-L82)).
- **Timer & Duration Cap**:
  - Active 1-second ticker updates `secondsElapsed`.
  - Cap enforced at 600 seconds (10 minutes) ([line 134](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/recording/domain/recording_service.dart#L134)).
- **Waveform & Amplitude**:
  - Normalizes dB (-60 to 0 dB) to 0.0-1.0 and feeds `WaveformView`.
- **SHA-256 Audio Hashing**:
  - [recording_service.dart:161-164](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/recording/domain/recording_service.dart#L161-L164): Computes genuine SHA-256 of saved WAV file bytes using `crypto` package.
- **Flaw: Fallback Fake Hash in Screen**:
  - If `_sessionResult == null` in [recording_screen.dart:98-100](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/recording/presentation/recording_screen.dart#L98-L100), the UI falls back to hardcoded string `'9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08'`.

---

### 4.2 Sensors, Permissions & GPS Policy
1. **Microphone Permission**:
   - Uses `permission_handler: ^13.0.2`.
   - Desktop fallback allows testing.
2. **GPS & Location Tracking**:
   - Uses `geolocator: ^14.0.1`.
   - Captures fix at start and fix at stop ([recording_service.dart:85, 159](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/recording/domain/recording_service.dart#L85-L159)).
   - Checks `position.isMocked` to detect GPS spoofing.
   - **Gaps**:
     - No continuous GPS tracking during interview.
     - No geofencing or territory verification against assigned administrative polygons.
3. **Battery & Storage Diagnostic Stubs**:
   - In [sensor_service.dart:80-84](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/recording/domain/sensor_service.dart#L80-L84):
     ```dart
     // 3. Battery check (sufficient if > 15%)
     const batteryStatus = SensorCheckStatus.ok;

     // 4. Storage check (> 100MB)
     const storageStatus = SensorCheckStatus.ok;
     ```
   - Both battery and storage checks are hardcoded constants. `battery_plus` and disk space query libraries are not integrated.

