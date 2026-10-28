# ADR 006: Multi-Signal Fraud Scoring, Diarization & PII Redaction

- **Status**: Accepted
- **Date**: 2026-10-29
- **Deciders**: Senior Mobile & Backend Engineer, Security Reviewer

## Context
Milestone M5 implements the core integrity, fraud prevention, and voter privacy protections required by the product specification and India's Digital Personal Data Protection (DPDP) Act 2023:
1. **F8 (Multi-Signal Fraud Scoring)**: Detect fabricated surveys, ghost interviews, and GPS spoofing without alerting dishonest surveyors.
2. **F9 (Audio Fingerprinting / Hash Collisions)**: Detect surveyor reuse of identical audio across multiple submissions.
3. **F10 (Verification Callbacks)**: Generate stratified audit sample for phone/in-person respondent verification.
4. **F11 (Speaker Separation / Diarization)**: Distinguish surveyor questions from citizen civic complaints.
5. **F12 (Automated PII Redaction)**: Detect and mask phone numbers, Aadhaar numbers, EPIC Voter IDs, emails, and names prior to analyst review or export.

## Decisions
1. **Multi-Signal Fraud Engine (`FraudEngine`)**:
   - Computes weighted risk signals from telemetry:
     - `MOCK_GPS_DETECTED` (weight 1.0; immediate escalation to `high`)
     - `DUPLICATE_AUDIO_HASH` (weight 1.0; immediate escalation to `high`)
     - `IMPLAUSIBLE_TRAVEL_SPEED` (> 100 km/h between sequential surveys)
     - `STATIC_COORDINATES_DUPLICATION` (< 5m distance within 10 minutes)
     - `POOR_GPS_ACCURACY` (> 100m radius)
     - `SHORT_DURATION` (< 20 seconds)
   - Assigns composite levels (`low`, `medium`, `high`) and reason codes.
   - Access is strictly restricted: surveyors receive HTTP 403 Forbidden; visible exclusively to supervisors and administrators.

2. **Verification Callbacks Workflow (`CallbackService`)**:
   - `POST /api/v1/integrity/callbacks/sample`: Generates stratified sample for campaign verification, prioritizing high and medium fraud risk cases.
   - `POST /api/v1/integrity/callbacks/{id}/outcome`: Logs supervisor verification results (`confirmed`, `disputed_ghost`, `wrong_person`, `unreachable`).

3. **Conversational Diarization (`SpeakerDiarizer`)**:
   - Turn-taking analysis classifying interviewer inquiry turns vs citizen response turns with confidence metrics.

4. **Regex & Entity PII Redaction (`RedactionEngine`)**:
   - Masks Indian phone numbers (`[REDACTED_PHONE]`), 12-digit Aadhaar patterns (`[REDACTED_AADHAAR]`), EPIC Voter IDs (`[REDACTED_VOTER_ID]`), emails, and honorific-prefixed names (`[REDACTED_NAME]`).
   - Persists redacted versions for export and analytical queries.

5. **Mobile Fraud Badging**:
   - `SupervisorReviewScreen` displays color-coded fraud risk chips (`FRAUD RISK: HIGH`, `MEDIUM`, `LOW`) on flagged submissions.

## Verification
- Backend tests (`test_fraud_and_privacy.py`):
  - Verified mock GPS detection triggers `high` risk.
  - Verified duplicate audio SHA-256 collision triggers `high` risk.
  - Verified surveyor token rejected with 403 on `/fraud-score`.
  - Verified stratified callback sampling and supervisor outcome logging.
  - Verified PII masking across Indian phone, Aadhaar, Voter ID, and names.
  - Verified conversational speaker diarization.
- Full backend suite: 18/18 tests passing.
- Mobile suite: 8/8 tests passing, 0 analyzer issues.

