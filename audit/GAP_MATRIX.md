# Gap Matrix (F1 – F18 & Non-Functional Requirements)

**Status Definitions**:
- **Missing**: Not present anywhere in the codebase.
- **Partial**: Present only in rudimentary form or lacking core requirements.
- **Present**: Fully implemented to specification and verified.
- **Present but Defective**: Implemented but contains bugs, security flaws, or specification violations.

| ID | Requirement | Status | Evidence (Paths & Lines) | Risk | Effort | Recommended Action |
|---|---|---|---|---|---|---|
| **F1** | Evidence-linked transcripts (timestamped segments, click-to-play clip for extracted issues) | **Missing** | [app.py:119-122](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/app.py#L119-L122) (only fetches `.text`, no timestamps requested or stored; no clip generation) | High | **M** | **Rewrite / Implement clean**: Use Whisper with `verbose_json` segment timestamps; map segments to audio time offsets. |
| **F2** | Consent-first recording flow (multilingual notice, affirmative consent, stored record, 1-tap withdrawal) | **Missing** | [app.py:105-108](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/app.py#L105-L108) (direct microphone button with zero consent capture or notice) | Critical (Legal DPDP) | **S-M** | **Rewrite / Implement clean**: Implement gating in Flutter app preventing record activation without affirmative consent entity. |
| **F3** | Separate relevance, sentiment, topic, and evidence fields (stance disabled by default) | **Partial** | [app.py:145-158](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/app.py#L145-L158) (only classifies binary `green`/`red` for relevance; no sentiment, topic, or confidence fields) | Medium | **S** | **Refactor prompt & schema**: Provide structured JSON schema returning `relevance`, `sentiment`, `topic`, `evidence_text`, and `confidence`. Explicitly instruct LLM not to infer political party preference. |
| **F4** | Original-language transcript preserved plus optional translation | **Partial** | [app.py:119-124](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/app.py#L119-L124) (stores raw transcript string in session, but does not identify source language or support secondary translation) | Medium | **S** | **Rewrite / Implement clean**: Store `original_text`, detect ISO language code, provide translation column in schema. |
| **F5** | Idempotent offline queue with visible states (`RECORDED` -> `QUEUED` -> `UPLOADING` -> `PROCESSED`) | **Missing** | None (No client-side database or upload queue exists) | High | **M** | **Implement clean**: Drift/SQLite state machine with client UUID idempotency keys and retry backoff. |
| **F6** | Evidence bundle per survey (audio hash, GPS with accuracy radius, mock-location flag, timestamps) | **Missing** | None (No geolocation, hashing, or device telemetry collected) | High | **M** | **Implement clean**: Combine SHA-256 audio hash, geolocator coordinates, accuracy radius, and mock flag into tamper-evident payload. |
| **F7** | Human review queue for low-confidence and flagged records | **Missing** | [app.py:202-210](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/app.py#L202-L210) (Admin page is an empty placeholder) | High | **M** | **Implement clean**: Dedicated supervisor queue with side-by-side audio, edit history, and correction auditing. |
| **F8** | Multi-signal fraud-risk score (Low/Medium/High with reasons, supervisor only) | **Missing** | None | High | **L** | **Implement clean (P1)**: Heuristic scoring engine evaluating GPS drift, submission intervals, audio duplicate check. |
| **F9** | Audio fingerprinting to detect reused recordings | **Missing** | None | Medium | **M** | **Implement clean (P1)**: Chromaprint / acoustic fingerprinting or spectral hash comparison. |
| **F10** | Verification callbacks (consequential re-contact workflow) | **Missing** | None | Low | **M** | **Implement clean (P1)**: Re-contact queue for supervisors with validation checklist. |
| **F11** | Speaker separation (surveyor vs. respondent turns) | **Missing** | None | Medium | **M** | **Implement clean (P1)**: PyAnnote or Whisper diarization pipeline. |
| **F12** | PII redaction (names, phone numbers, voter IDs masked in transcripts) | **Missing** | None | High (DPDP) | **M** | **Implement clean (P1)**: NER-based regex and transformer redaction pipeline. |
| **F13** | Accuracy dashboard (WER per language/noise, classification precision/recall) | **Missing** | None | Medium | **M** | **Implement clean (P1)**: Evaluation harness comparing AI output to golden test sets. |
| **F14** | Code-switching and glossary support | **Missing** | None | Medium | **M** | **Implement clean (P1)**: Local vocabulary prompts and multi-language segment routing. |
| **F15** | Editable issue taxonomy with versioned prompts | **Missing** | None | Medium | **S** | **Implement clean (P1)**: Campaign taxonomy settings stored in DB and injected into prompt templates. |
| **F16** | Sampling and weighting module (quotas, weights, margin of error) | **Missing** | None | Medium | **L** | **Implement clean (P1)**: Demographic and booth weighting calculation engine. |
| **F17** | Publication guardrails (block/warn on restricted election windows) | **Missing** | None | Medium | **S** | **Implement clean (P1)**: Timezone-aware date window validation in export API. |
| **F18** | Export and integrations (CSV, Excel, ODK/KoboToolbox compatible) | **Missing** | None | Low | **S** | **Implement clean (P1)**: Export endpoints generating structured CSV/ODK schemas. |
| **NFR-1** | Multi-tenant isolation | **Missing** | None (Single session state, no tenant identifiers) | Critical | **M** | **Implement clean**: Enforce `tenant_id` at API middleware, database row level, and storage paths. |
| **NFR-2** | Storage security & encryption at rest | **Missing** | None (Audio stored unencrypted in memory/temp) | High | **M** | **Implement clean**: SQLCipher for client database; SSE-S3/AES-256 for audio storage. |
| **NFR-3** | Offline-first field reliability | **Missing** | None | High | **M** | **Implement clean**: Full local state persistence in Flutter before any network request. |

