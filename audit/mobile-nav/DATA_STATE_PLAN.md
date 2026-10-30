# Data Layer, State Management & Persistence Plan

**Status**: Approved Specification (Stage 2)  
**Database Engine**: Persistent SQLite with SQLCipher Encryption  
**State Architecture**: Flutter Riverpod 3.x (Clean Domain Separation)  

---

## 1. Persistent Encrypted Database (SQLCipher)

### 1.1 Remediation of the In-Memory Defect
The production instantiation in [`database_provider.dart`](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/core/database/database_provider.dart) is replaced:

```dart
final databaseProvider = Provider<SurveyDatabase>((ref) {
  // Production encrypted SQLite database backed by Android/iOS sandboxed storage
  final dbPath = ref.watch(databasePathProvider);
  final dbKey = ref.watch(databaseKeyProvider);
  
  final db = SqliteSurveyDatabase.openEncryptedFile(
    path: dbPath,
    encryptionKey: dbKey,
  );
  ref.onDispose(() => db.close());
  return db;
});
```

### 1.2 Database Encryption Scheme
1. **Key Generation**: A high-entropy 256-bit AES database encryption key is generated on first launch using `crypto.Random.secure()`.
2. **Key Storage**: The key is stored in hardware Keystore / Keychain via `FlutterSecureStorage`.
3. **Cipher Execution**: On database open, the app executes:
   ```sql
   PRAGMA key = 'x''<64-hex-char-aes-key>''';
   PRAGMA cipher_compatibility = 4;
   PRAGMA kdf_iter = 256000;
   ```

---

## 2. Full Database Schema & Table Definitions

The encrypted SQLite database contains 5 core operational tables:

```sql
-- 1. Persistent Offline Survey Queue
CREATE TABLE IF NOT EXISTS survey_queue (
  survey_id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL,
  tenant_id TEXT NOT NULL,
  surveyor_id TEXT NOT NULL,
  state TEXT NOT NULL,                  -- 'DRAFT', 'RECORDED', 'QUEUED', 'UPLOADING', 'UPLOADED', 'PROCESSED', 'FAILED_RETRYABLE', 'FAILED_NEEDS_ATTENTION', 'WITHDRAWN', 'PURGED'
  target_household_id TEXT,
  demographics_json TEXT,               -- {"age_bracket":"26-40","gender":"Female"}
  structured_answers_json TEXT,         -- {"q1":"drinking_water"}
  local_audio_path TEXT,
  audio_sha256 TEXT,
  file_size_bytes INTEGER NOT NULL DEFAULT 0,
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  consent_id TEXT NOT NULL,
  gps_samples_json TEXT NOT NULL,
  is_mock_gps INTEGER NOT NULL DEFAULT 0,
  retry_count INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- 2. DPDP Statutory Consent Records
CREATE TABLE IF NOT EXISTS consent_records (
  consent_id TEXT PRIMARY KEY,
  survey_id TEXT NOT NULL UNIQUE,
  campaign_id TEXT NOT NULL,
  tenant_id TEXT NOT NULL,
  surveyor_id TEXT NOT NULL,
  respondent_phone_encrypted TEXT,
  receipt_reference_code TEXT NOT NULL UNIQUE,
  notice_version TEXT NOT NULL,
  language_code TEXT NOT NULL,
  consent_method TEXT NOT NULL,
  receipt_shared_method TEXT,
  granted_at TEXT NOT NULL,
  is_withdrawn INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- 3. Assigned Targets & Territory Households
CREATE TABLE IF NOT EXISTS assigned_targets (
  target_id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL,
  ward_name TEXT NOT NULL,
  address TEXT NOT NULL,
  head_of_household TEXT,
  target_lat REAL,
  target_lng REAL,
  status TEXT NOT NULL DEFAULT 'PENDING', -- 'PENDING', 'COMPLETED', 'REFUSED'
  assigned_to_surveyor TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- 4. Evidence Clip Access Audit Trail (F1 / F7)
CREATE TABLE IF NOT EXISTS evidence_access_logs (
  log_id TEXT PRIMARY KEY,
  survey_id TEXT NOT NULL,
  classification_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  start_ms INTEGER NOT NULL,
  end_ms INTEGER NOT NULL,
  access_type TEXT NOT NULL,
  accessed_at TEXT NOT NULL,
  is_synced INTEGER NOT NULL DEFAULT 0
);

-- 5. Immutable Operational Audit Events
CREATE TABLE IF NOT EXISTS audit_events (
  event_id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  target_id TEXT NOT NULL,
  field_name TEXT NOT NULL,
  old_value TEXT,
  new_value TEXT NOT NULL,
  reason TEXT NOT NULL,
  created_at TEXT NOT NULL,
  is_synced INTEGER NOT NULL DEFAULT 0
);
```

---

## 3. Queue State Machine & Auto-Recovery

```mermaid
stateDiagram-v2
    [*] --> Draft: Create Survey
    Draft --> Recorded: Stop Audio & Compute SHA-256
    Draft --> Recorded: Skip Audio (Structured Only)
    Recorded --> Queued: User Enqueues Survey

    Queued --> Uploading: Network Online / Sync Daemon
    Uploading --> Uploaded: HTTP 200 & Server Hash Matches
    Uploading --> FailedRetryable: Network Timeout / Dropped Packets
    FailedRetryable --> Queued: Exponential Backoff Retry

    Uploaded --> Processing: Server Ingests Bundle
    Processing --> Processed: AI Transcription & Classifications Ready
    Processing --> FailedNeedsAttention: Hash Mismatch / Corruption

    state "DPDP Revocation Pipeline" as Revocation {
        Queued --> Withdrawn: User Withdrew Consent
        Uploaded --> Withdrawn: Hotline DPO Withdrawal
        Processed --> Withdrawn: Hotline DPO Withdrawal
        Withdrawn --> Purged: Local Audio File Shredded
    }
```

### Auto-Recovery Logic:
- If app crashes or process is terminated while an item is in state `UPLOADING`, upon app relaunch, `SyncDaemonService` automatically resets all `UPLOADING` records back to `QUEUED` so they can be safely re-uploaded.

---

## 4. Riverpod Provider Restructuring

To eliminate circular dependencies and router re-creations:

1. **`routerProvider` Refactoring**:
   - Change from `Provider<GoRouter>` with `ref.watch(authProvider)` to:
     ```dart
     final routerProvider = Provider<GoRouter>((ref) {
       final authNotifier = ref.read(authProvider.notifier);
       return GoRouter(
         refreshListenable: GoRouterRefreshStream(authNotifier.stream),
         redirect: (context, state) => ...
       );
     });
     ```
   - This ensures `GoRouter` is instantiated **once**, and reactive state updates trigger internal redirects without destroying navigator keys.
2. **Feature Provider Decomposition**:
   - `auth_providers.dart`: `authProvider`, `sessionTimeoutProvider`.
   - `survey_providers.dart`: `activeSurveyDraftProvider`, `surveyQueueProvider`, `surveyHistoryProvider`.
   - `sync_providers.dart`: `syncDaemonProvider`, `connectivityStreamProvider`.
   - `sensor_providers.dart`: `sensorDiagnosticsProvider`, `locationTrackerProvider`.

---

## 5. Audit-Log & Access-Log Sync Protocol

To resolve the gap where access logs and supervisor corrections were never uploaded:
1. `SyncDaemonService` is expanded with a secondary sync pipeline:
   - Queries `SELECT * FROM audit_events WHERE is_synced = 0`.
   - Posts batch to `POST /api/v1/audit/events`.
   - On HTTP 200, executes `UPDATE audit_events SET is_synced = 1`.
2. Queries `SELECT * FROM evidence_access_logs WHERE is_synced = 0`:
   - Posts batch to `POST /api/v1/evidence/access-logs`.
   - On HTTP 200, marks `is_synced = 1`.

