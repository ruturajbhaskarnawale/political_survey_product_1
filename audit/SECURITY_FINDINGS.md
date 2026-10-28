# Security and Privacy Findings

**Audit Scope**: Repository root and subdirectories of `AI_Political_Survey_Demo`.  
**Standard**: OWASP Mobile Top 10, OWASP API Security Top 10, India Digital Personal Data Protection (DPDP) Act 2023 & DPDP Rules 2025.

---

## Findings Summary

| Finding ID | Severity | Category | Title | Status |
|---|---|---|---|---|
| **SEC-01** | **CRITICAL** | Secrets Management | Live OpenAI API Key Hardcoded in Source Code | Verified Active Vulnerability |
| **SEC-02** | **CRITICAL** | Privacy & Compliance | Covert / Non-Consensual Audio Recording Exposure | Missing Gating |
| **SEC-03** | **HIGH** | Authentication | Client-Side Mock Authentication Bypass | No Auth Layer |
| **SEC-04** | **HIGH** | Data Isolation | Absence of Multi-Tenancy Controls | Missing Tenant Context |
| **SEC-05** | **HIGH** | Data at Rest | Unprotected Audio and Plaintext Storage | No Encryption at Rest |
| **SEC-06** | **MEDIUM** | Compliance / DPDP | Cross-Border Audio Ingestion to Third-Party AI | Compliance Liability |
| **SEC-07** | **MEDIUM** | Input Validation | Unvalidated Audio File Upload & Arbitrary Size | DoS / Injection Vector |

---

## Detailed Findings

### SEC-01: Live OpenAI API Key Hardcoded in Source Code
- **Severity**: **CRITICAL**
- **OWASP Category**: M9 - Insecure Data Storage / A07:2021 - Identification and Authentication Failures
- **Evidence**:
  - File: [app.py:10](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/app.py#L10)
  - Masked Value: `client = OpenAI(api_key="<REDACTED_API_KEY>")`
- **Impact**: Any user or client with access to the code or app bundle can extract this API key, incur arbitrary charges, hijack quota, or exfiltrate private survey data submitted through OpenAI endpoints.
- **Recommended Fix**:
  1. **Immediately revoke** this key in the OpenAI developer console.
  2. Move API credentials strictly to the backend server environment (`.env` managed by a secret manager).
  3. Never embed third-party AI keys in client-side code or public repositories.

---

### SEC-02: Covert / Non-Consensual Audio Recording Exposure
- **Severity**: **CRITICAL**
- **OWASP / Legal**: India DPDP Act 2023, Sections 5 & 6 (Notice and Consent); DPDP Rules 2025.
- **Evidence**:
  - File: [app.py:107-108](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/app.py#L107-L108)
  ```python
  audio_bytes = st.audio_input("🎤 Click to Record Your Voice")
  ```
- **Impact**: The application allows initiating an audio recording without presenting a consent notice, without identifying data controllers/processors, and without recording an affirmative consent action. Under DPDP Rules 2025, recording voice data without itemized, plain-language consent in a recognized language carries significant statutory penalties and legal invalidity.
- **Recommended Fix**:
  - Implement a mandatory, blocking Consent workflow in the mobile client.
  - Recording hardware must remain physically disabled in the software until a valid `consent_record` (with notice version, language, timestamp, and surveyor ID) is committed.
  - Implement a visible recording indicator and a 1-tap withdrawal mechanism that halts processing and queues data purging.

---

### SEC-03: Client-Side Mock Authentication Bypass
- **Severity**: **HIGH**
- **OWASP Category**: API2:2023 - Broken Authentication
- **Evidence**:
  - File: [app.py:43-46](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/app.py#L43-L46)
  ```python
  if st.button("Login"):
      if email and password:
          st.session_state.page = "home"
          st.rerun()
  ```
- **Impact**: Any non-empty email and password grants full access to the application and the "admin" dashboard. There is no verification of passwords, no password hashing (Argon2id/bcrypt), no session token issuance (JWT/Paseto), and no role-based access control (RBAC).
- **Recommended Fix**:
  - Implement a dedicated `/auth/login` endpoint on the FastAPI backend issuing short-lived cryptographically signed JWT access tokens and secure refresh tokens.
  - Enforce role-based authorization (`Surveyor`, `Supervisor`, `Analyst`, `Admin`).

---

### SEC-04: Absence of Multi-Tenancy Controls
- **Severity**: **HIGH**
- **OWASP Category**: API1:2023 - Broken Object Level Authorization
- **Evidence**:
  - Global unisolated state: [app.py:22-23](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/app.py#L22-L23), [data.json:1](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/data.json#L1).
- **Impact**: Campaigns and surveys lack any tenant boundaries. In a multi-organization deployment, data from one political campaign or agency would be directly accessible by another.
- **Recommended Fix**:
  - Enforce server-side `tenant_id` extraction from verified authentication tokens.
  - Require `tenant_id` scoping in every database query, cache key, and object storage directory path (`/tenants/{tenant_id}/surveys/...`).

---

### SEC-05: Unprotected Audio and Plaintext Storage
- **Severity**: **HIGH**
- **OWASP Category**: M9 - Insecure Data Storage
- **Evidence**:
  - File: [app.py:114-116](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/app.py#L114-L116)
  ```python
  with tempfile.NamedTemporaryFile(delete=False, suffix=".wav") as tmp:
      tmp.write(audio_bytes.getbuffer())
  ```
- **Impact**: Voice data of respondents is written unencrypted to OS temporary directories (`tempfile`) without strict access permissions or cleanup on failure.
- **Recommended Fix**:
  - On the client: Store pending audio in the app's internal sandbox; encrypt offline database using SQLCipher.
  - On the server: Store audio in private object storage (e.g. S3-compatible) with server-side encryption enabled (SSE-S3/AES-256) and access granted only via short-lived signed URLs.

---

### SEC-06: Cross-Border Audio Ingestion to Third-Party AI
- **Severity**: **MEDIUM**
- **OWASP / Legal**: DPDP Act 2023 cross-border data transfer provisions.
- **Evidence**: Direct unredacted voice buffer transmission to external US-hosted OpenAI API endpoints ([app.py:119-122](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/app.py#L119-L122)).
- **Impact**: Uploading raw voter voices containing political opinions to an offshore cloud API without contractual data processor guarantees or data residency controls creates regulatory exposure.
- **Recommended Fix**:
  - Document the speech/LLM provider as an official Data Processor under DPDP.
  - Benchmark self-hosted or regional models (e.g., self-hosted Whisper in Indian data centres) or ensure enterprise zero-retention / local hosting terms.

---

### SEC-07: Unvalidated Audio File Upload & Arbitrary Size
- **Severity**: **MEDIUM**
- **OWASP Category**: API8:2023 - Security Misconfiguration / Denial of Service
- **Evidence**: [app.py:107-115](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/app.py#L107-L115) accepts arbitrary audio input without format validation, magic byte checking, or size bounds.
- **Impact**: Surveyors or malicious actors could upload excessively large files (e.g., `response.wav` is 105 MB in the workspace), leading to client memory exhaustion or high backend billing costs.
- **Recommended Fix**:
  - Enforce maximum duration (e.g., 5-10 minutes) and compress to standard formats (AAC/Opus at 32-64 kbps).
  - Backend must validate MIME type, file header magic numbers, and reject uploads exceeding strict size limits.

