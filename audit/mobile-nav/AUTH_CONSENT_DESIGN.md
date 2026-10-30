# Auth, DPDP Consent & Withdrawal Architectural Design

**Status**: Approved Specification (Stage 2)  
**Security Standard**: OWASP Mobile Top 10, India Digital Personal Data Protection (DPDP) Act 2023  

---

## 1. Server-Derived Roles & Authentication Lifecycle

### 1.1 Server-Derived Roles Rule
- Roles are NEVER selected or asserted by the mobile client.
- The client sends credentials (`email`, `password`) to `POST /api/v1/auth/login`.
- The server validates credentials against the organization directory and issues a cryptographically signed JWT containing:
  ```json
  {
    "sub": "usr_948201",
    "email": "priya.sharma@fieldsurvey.internal",
    "name": "Priya Sharma",
    "role": "surveyor",
    "tenant_id": "tenant_pune_municipal",
    "exp": 1793404800
  }
  ```
- The mobile app parses the claims and instantiates `AuthUser`. The client role is strictly read-only and immutable.
- All "Role Switcher" dropdowns in `login_screen.dart` and `settings_screen.dart` are permanently excised from production code.

---

## 2. Offline Sign-In & Session Policy (72-Hour Rule)

Per Gate 1 Owner Approval:
- **Maximum Offline Window**: **72 hours (3 calendar days)**.
- **Session Tokens Storage**:
  - `access_token` and `refresh_token` stored in `SecureTokenStorage` backed by Android Keystore / iOS Keychain.
  - Salt-hashed offline unlock PIN stored in Keystore.
- **Offline Validation Flow**:
  1. On cold launch, if network is unavailable, the app reads `last_online_auth_timestamp` from `SecureTokenStorage`.
  2. If `DateTime.now().difference(lastAuth) <= Duration(hours: 72)`:
     - The offline session is restored as valid.
     - The app prompts for the App Lock PIN or biometrics.
  3. If `DateTime.now().difference(lastAuth) > Duration(hours: 72)`:
     - The offline session is locked as **expired**.
     - An alert is displayed: *"Offline validity expired (72h limit). Please connect to the internet to verify your operational session."*
     - The offline database remains intact and encrypted on disk; no survey data is deleted.

---

## 3. App Lock Design (Biometrics & 6-Digit PIN)

Per Gate 1 Owner Approval:
- **Idle Trigger**: **5 minutes** of app inactivity or backgrounding.
- **Hardware Biometrics**: Uses `local_auth: ^2.3.0` for fingerprint / face unlock.
- **Fallback PIN**:
  - Mandatory 6-digit numeric PIN created during first-time onboarding.
  - Stored as Argon2id or PBKDF2-HMAC-SHA256 hash inside `FlutterSecureStorage`.
  - Enforces 5-attempt limit before a 30-second lockout delay.
- **Emergency Sign-Out**:
  - Available on the lock screen if a surveyor forgets their PIN.
  - Requires typed confirmation and warns of unsynced surveys before clearing credentials.

---

## 4. Extended Consent Record Schema

The SQLite schema is extended to support respondent phone numbers, receipt references, and manual sharing states:

```sql
CREATE TABLE IF NOT EXISTS consent_records (
  consent_id TEXT PRIMARY KEY,
  survey_id TEXT NOT NULL UNIQUE,
  campaign_id TEXT NOT NULL,
  tenant_id TEXT NOT NULL,
  surveyor_id TEXT NOT NULL,
  respondent_phone_encrypted TEXT,    -- AES-256 encrypted Indian 10-digit mobile
  receipt_reference_code TEXT NOT NULL UNIQUE, -- e.g. "PNE-7829-X"
  notice_version TEXT NOT NULL,       -- e.g. "v2025.1"
  language_code TEXT NOT NULL,        -- 'en', 'hi', 'mr'
  consent_method TEXT NOT NULL,       -- 'affirmative_tap', 'verbal_witnessed'
  receipt_shared_method TEXT,         -- 'sms_intent', 'whatsapp_intent', 'skipped'
  granted_at TEXT NOT NULL,           -- ISO-8601 UTC
  is_withdrawn INTEGER NOT NULL DEFAULT 0,
  sync_state TEXT NOT NULL DEFAULT 'PENDING', -- 'PENDING', 'SYNCED'
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
```

### Reference Code Format:
- **Structure**: `[3-Letter Ward Prefix]-[4-Digit Random]-[Checksum]` (e.g. `PNE-7829-X`).
- Printed / shared to citizen for subsequent right-to-withdraw requests.

---

## 5. Append-Only Withdrawal Events & Purge Protocol

### 5.1 Respondent Withdrawal Routing
Per Gate 1 Owner Resolution:
- Citizens without an app who wish to withdraw their consent contact the **Central DPO Telephone Hotline** (e.g., `1800-555-DPDP`) printed on their receipt.
- The DPO operator keys the citizen's `receipt_reference_code` and verifying phone number into the Web Admin Portal.
- The backend immediately flags the survey as `WITHDRAWN` and queues cloud audio deletion.

### 5.2 Mobile Client In-Field Withdrawal Sync
When the mobile sync daemon polls or connects:
1. `GET /api/v1/surveys/withdrawn-ids`:
   - Returns array of revoked survey UUIDs for that campaign.
2. **Local Client Purge Actions**:
   - For any local survey matching a withdrawn ID:
     a. Transition `survey_queue.state` -> `QueueState.withdrawn`.
     b. **Physical File Shredding**: Overwrite the local `.wav` audio file with random bytes, then execute `File.delete()`.
     c. Overwrite `gps_samples_json` with `'[PURGED_PER_DPDP_WITHDRAWAL]'`.
     d. Transition state -> `QueueState.purged`.
     e. Write immutable event into `audit_events` table.
3. **Local Surveyor Manual Withdrawal** (For in-field requests made directly to surveyor):
   - Surveyor enters `receipt_reference_code` into Survey Detail -> "Citizen Withdrawal Request".
   - App records an immutable `AuditEvent` (`event_type: 'consent_withdrawn_field'`).
   - Immediately shreds the local audio file.
   - Pushes withdrawal event to `POST /api/v1/surveys/:id/withdraw` with highest network priority.

