# Risk Register, Architectural Decision Records (ADRs) & Governance

**Status**: Approved Specification (Stage 2)  
**Target Project**: Field Survey Mobile Engine  

---

## 1. Risk Register

| Risk ID | Category | Risk Description | Probability | Impact | Mitigation Strategy |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **RSK-01** | Data Loss | Unencrypted device storage compromised if surveyor phone is lost or stolen. | Medium | Critical | Mandate SQLCipher 256-bit AES encryption with Keystore-backed key; enforce 5-minute biometric/PIN app lock. |
| **RSK-02** | Legal / DPDP | Citizen withdrawal request received by DPO hotline fails to propagate to field phone offline. | Medium | High | Implement two-way sync: backend returns revoked survey IDs upon reconnection; client shreds local audio and purges coordinates. |
| **RSK-03** | Performance | 2GB RAM field devices suffer frame drops or out-of-memory crashes during audio recording. | High | High | Implement Lite Mode (disables animations); stream 16kHz WAV directly to disk buffer; enforce 10-minute cap. |
| **RSK-04** | Operational | Surveyors attempt to submit fake surveys using mock GPS apps. | High | High | Silently flag `is_mock: true` in evidence bundle for supervisor audit triage without alerting surveyor. |
| **RSK-05** | Backend Alignment | Mobile implementation outpaces NestJS backend migration (e.g. household assignments endpoint). | Medium | Medium | Maintain local SQLite mock fallback for new endpoints until backend endpoints are officially certified. |

---

## 2. Architectural Decision Records (ADRs)

### ADR-001: Navigation Library & Shell Architecture
- **Status**: **ACCEPTED**
- **Context**: The existing router used `ShellRoute` in `GoRouter 18.x`, which disposes of child widgets on every bottom navigation tab switch, discarding user scroll positions and in-progress form inputs.
- **Decision**: Migrate the entire application navigation shell to `StatefulShellRoute.indexedStack`.
- **Consequences**:
  - *Positive*: Independent Navigator stacks per tab; complete state preservation across tab switches.
  - *Positive*: Seamless integration with Riverpod reactive auth stream via `GoRouterRefreshStream`.
  - *Negative*: Requires explicit mapping of branch index logic when dynamic role changes occur.

---

### ADR-002: Bottom Navigation Tab Model & Evidence Isolation
- **Status**: **ACCEPTED**
- **Context**: The previous navigation bar included an `Evidence` tab visible to all users, exposing AI classifications, sentiment analyses, and confidence scores to field surveyors.
- **Decision**:
  1. For **Field Surveyors**: Enforce a 3-tab layout: `Home`, `Surveys` (Queue + History), and `Profile`. Completely remove the top-level `Evidence` tab.
  2. For **Supervisors & Admins**: Enforce a 4-tab layout: `Home`, `Surveys`, `Review` (QA Queue), and `Profile`.
  3. Evidence clip playback is strictly relocated inside `SurveyDetailScreen` and conditionally rendered only when the authenticated user possesses the `supervisor` or `admin` role.
- **Consequences**:
  - *Positive*: Completely resolves User Answer 5 requirement ("only supervisor sees AI classifications and fraud flags").
  - *Positive*: Streamlines surveyor UX to focus strictly on data collection and offline upload reliability.

---

### ADR-003: Offline Session Expiration Policy & Keystore Encryption
- **Status**: **ACCEPTED**
- **Context**: Field surveyors operate in remote rural areas with intermittent connectivity. Offline authentication and storage must balance field operational continuity with DPDP data protection mandates.
- **Decision**:
  1. Enforce a **72-hour maximum offline window** for cached sessions.
  2. Implement an automatic **5-minute idle App Lock** requiring biometric or 6-digit PIN authentication.
  3. Encrypt the persistent SQLite database using SQLCipher with a 256-bit AES key stored in Android Keystore / iOS Keychain.
- **Consequences**:
  - *Positive*: Surveyors can work offline for up to 3 days without network interruption.
  - *Positive*: If a device is stolen, offline resident surveys cannot be extracted or viewed without biometric/PIN authentication.
  - *Negative*: Requires surveyors to connect to the internet at least once every 72 hours to re-validate operational status.

---

## 3. Decisions Reconciled with Owner Guidance

1. **Respondent Contact Capture**: Captured as 10-digit Indian Mobile Number (`^[6-9]\d{9}$`) and encrypted at rest in SQLite.
2. **Consent Receipt Sharing**: Generated on-screen with unique reference code (`PNE-7829-X`) and shared via Android Native Share Intent (SMS / WhatsApp).
3. **Withdrawal Intake Channel**: Received via Central DPO Telephone Hotline and keyed into the Web Admin Portal by supervisors, syncing revocation down to mobile devices upon reconnection.
4. **Structured Question Sequencing**: Demographics and multiple-choice questions precede the voice interview; surveyors may choose audio interview or structured-only.
5. **Territory Assignments**: Home screen provides designated assigned targets synced from server alongside free-form walk-in options.

