# ADR 002: Backend Core Architecture, Multi-Tenant Isolation & Resumable Upload Integrity

- **Status**: Accepted
- **Date**: 2026-10-29
- **Deciders**: Senior Mobile & Backend Engineer, Security Reviewer

## Context
Milestone M1 requires building the multi-tenant backend foundation to address vulnerabilities SEC-03 (Authentication Bypass), SEC-04 (Missing Multi-Tenancy Controls), SEC-05 (Unprotected Audio Storage), and SEC-07 (Unvalidated Uploads), while laying the groundwork for F2 (Consent-First Gate), F5 (Idempotency), and F6 (Evidence Bundle).

## Decisions
1. **Authentication & RBAC (SEC-03)**:
   - Implemented Argon2id password hashing using `passlib[argon2]` to protect surveyor and supervisor credentials against GPU cracking.
   - Implemented signed JWT access tokens (short-lived, 30 minutes) and refresh tokens (7 days). Tokens cryptographically encode `sub` (user_id), `tenant_id`, and `role`.
   - Role-based authorization (`require_roles([UserRole.ADMIN, UserRole.SUPERVISOR])`) enforced on sensitive administrative endpoints.

2. **Mandatory Tenant Isolation (SEC-04, NFR Tenant Isolation)**:
   - `tenant_id` is never accepted as a client-trusted query parameter or request body input. It is strictly extracted server-side from the verified authentication token via `CurrentUserContext`.
   - Every database table (`tenants`, `users`, `campaigns`, `surveys`, `consents`, `audio_objects`, `evidence_bundles`, `transcripts`, `classifications`, `fraud_signals`, `fraud_scores`, `review_events`, `access_logs`, `retention_policies`) carries a foreign key `tenant_id`.
   - Every database query and storage lookup applies an explicit `tenant_id == ctx.tenant_id` filter.
   - Storage isolation: Audio files are stored under tenant-scoped subdirectories (`/storage/{tenant_id}/{survey_id}/`).

3. **Consent-First Gating (F2, DPDP Act 2023)**:
   - `POST /api/v1/surveys` enforces mandatory submission of affirmative consent parameters (`notice_version`, `language`, `method`).
   - One-tap consent withdrawal (`POST /api/v1/surveys/{id}/withdraw`) immediately transitions the survey state to `WITHDRAWN` and purges physical audio files from storage.

4. **Upload Validation & Tamper-Evident Hash Verification (F5, F6, SEC-05, SEC-07)**:
   - Client-generated `survey_id` UUID serves as the idempotency key; duplicate submissions return the existing survey without creating orphan records.
   - Magic byte header inspection validates genuine audio formats (RIFF/WAV, Ogg, MP3, AAC/M4A), rejecting disguised or malicious binaries.
   - Uploaded payload SHA-256 hash is computed in real time and verified against both `X-Content-SHA256` HTTP headers and the pre-registered evidence bundle hash.
   - Size limit strictly capped at 25 MB per recording to prevent Denial of Service and match upstream speech model boundaries.

5. **Access Logging**:
   - Every login, upload, clip playback request, and consent withdrawal is logged into `access_logs`.

## Verification
- Comprehensive automated test suite (`backend/tests`) executed with 9/9 tests passing:
  - `test_cross_tenant_survey_isolation` (confirmed 404 Fail-Closed across cross-tenant upload, playback, and withdrawal attacks).
  - `test_campaign_list_tenant_isolation` (isolated tenant campaign views).
  - `test_survey_creation_idempotency` (idempotent retries).
  - `test_audio_sha256_hash_mismatch_rejected` (tamper rejection).
  - `test_audio_invalid_magic_bytes_rejected` (magic byte format rejection).
  - `test_consent_withdrawal_purges_audio` (DPDP purge verification).

