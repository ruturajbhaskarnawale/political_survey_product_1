# ADR 011: Evidence Access Auditing, Reason-Required Supervisor Corrections, and Release Hardening

- **Status**: Accepted
- **Date**: 2026-10-29
- **Deciders**: Lead Flutter Architect, Principal Security & Compliance Engineer

## Context
Under Milestone M3 and Phase 4 requirements:
1. Every access to sensitive citizen voice recordings (including audio clip playback) must be immutably recorded with actor identity, timestamp, clip bounds, and access purpose to comply with DPDP and evidence chain-of-custody requirements.
2. Supervisor QA corrections to AI classifications must strictly require an audit rationale and write an immutable audit event (`AuditEvent`) tracking old vs. new values and the supervisor's actor ID.
3. Production paths must scrub all Personally Identifiable Information (PII) including physical file paths, raw GPS coordinates, and auth tokens from application logs.
4. Flavor entrypoints (`main_dev.dart`, `main_staging.dart`, `main_prod.dart`) must configure debug banners off and use environment-specific configurations.

## Decisions

1. **Immutable Evidence Access Logging (`EvidenceAccessLog`)**:
   - Integrated into `SqliteSurveyDatabase` and `SurveyResultsViewScreen`.
   - On tapping "Play Clip", millisecond boundaries (`startMs`, `endMs`), user identifier (`userId`), survey ID (`surveyId`), and UTC timestamp are recorded before streaming audio.
   - Built an audit modal accessible directly in the app bar to inspect the immutable access trail.

2. **Reason-Enforced Supervisor Corrections (`SupervisorReviewScreen`)**:
   - Form inputs validate that both the corrected field (`topic` or `relevance`) and the audit reason are non-empty.
   - Persists an `AuditEvent` with `eventType: 'classification_corrected'`, tracking the old classification, new classification, supervisor ID, and stated reason.
   - Saves locally to SQLite and syncs downstream to the backend audit ledger.

3. **Log Sanitization & PII Scrubbing (`AppLogger`)**:
   - `AppLogger.redact()` applies regex filters to sanitize:
     - Local sandboxed audio paths (`(/[^\s]+\.(wav|m4a|mp3|aac))` -> `[AUDIO_PATH_REDACTED]`).
     - Raw GPS coordinates (`([-+]?\d{1,2}\.\d+),\s*([-+]?\d{1,3}\.\d+)` -> `[GPS_COORDINATES_REDACTED]`).
     - Bearer tokens and JWTs (`eyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+` -> `[TOKEN_REDACTED]`).

4. **Multi-Flavor Build Configuration**:
   - Separated into `main_dev.dart`, `main_staging.dart`, and `main_prod.dart`.
   - `debugShowCheckedModeBanner: false` enforced across release configurations.

## Verification
- `test/phase4_results_review_and_hardening_test.dart`:
  - 1. Verified `EvidenceAccessLog` written to SQLite on clip playback.
  - 2. Verified supervisor correction records `AuditEvent` with old and new values and reason.
  - 3. Verified `AppLogger.redact()` scrubs audio paths, GPS coordinates, and JWT tokens.
- `flutter test`: 26/26 tests passing across all test suites.
- `flutter analyze`: 0 issues found.

