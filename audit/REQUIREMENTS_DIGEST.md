# Requirements Digest: AI Political Field-Survey App Engine

Based on the research PDF (*AI Political Survey App Engine: Competitive Gap Analysis & Feature Plan*), this digest establishes the product baseline, competitive landscape, core gaps, and maps features F1 through F18 to project priorities.

---

## 1. Executive Summary & Market Positioning
- **The Core Problem**: Current tools split into two camps:
  1. *Election Suites* (Smart Neta, Campaign Mitra, LeadNXT, Prasaar, QuantPoll): digitize forms, maps, and booth analytics, but lack evidence linking claims to recorded words.
  2. *Audio-capable survey tools* (onesurvey, Pro Survey, SurveyCTO, ODK): capture background or interview audio as raw attachments that nobody listens to at scale, providing weak fraud protection.
  3. *AI voice products* (GeoPoll, GraspAI, Shrota): put AI in the interviewer role or provide managed black-box services.
- **The Wedge Opportunity**: An auditable **evidence layer** for field surveys. Every reported metric/issue connects directly to what a voter actually said, backed by affirmative consent, tamper-evident telemetry (GPS + audio hash), and multi-signal fraud scoring.
- **Initial Target Buyers**: Survey agencies, research consultancies, and civil-society pollsters who must defend their methodology and data integrity. Secondarily, political campaigns seeking audit-backed field ground truth.

---

## 2. Competitive Landscape & 12 Market Gaps
| # | Market Gap | Description from Research Baseline |
|---|---|---|
| **1** | **Traceability** | Systems store answers without evidence; cannot drill from aggregate numbers to raw audio clips. |
| **2** | **Unused Audio** | Audio captured as passive file attachments; unindexed, unlinked, and unverified. |
| **3** | **Consent-First Flow** | Tools record covertly ("secret recording" in Pro Survey) or bundle consent. Fails DPDP Act 2023 / Rules 2025. |
| **4** | **Calibrated Fraud Scoring** | No explainable, multi-signal fraud risk scores with published false-positive/negative rates. |
| **5** | **Language Accuracy Evidence** | Multilingual claims made without published Word Error Rates (WER) or code-switching handling. |
| **6** | **Separation of Issue & Sentiment** | Tools conflate civic issues with political party stance; LLMs risk inferring voter leaning. |
| **7** | **Unsound Voice-Tone Inferences** | Dubious claims of extracting political leanings from vocal tone (culturally variable, scientifically contested). |
| **8** | **Survey Methodology Deficits** | Missing sampling quotas, booth stratification, weighting, coverage maps, and margin-of-error warnings. |
| **9** | **Human Oversight Deficits** | Absence of dedicated review queues for low-confidence AI segments with audit-logged corrections. |
| **10** | **Respondent-Side Rights** | Lack of simple consent withdrawal, correction, and automated retention/purging mechanisms. |
| **11** | **Device Realism** | Lack of hardening for low-RAM Android phones, battery optimization, and network disruption. |
| **12** | **Publication Guardrails** | Lack of automated blocks/warnings during statutory blackout / silent periods (ECI rules). |

---

## 3. Prioritized Feature Mapping (F1 – F18)

| ID | Feature Name | Priority | Gap Addressed | Acceptance Criteria Summary |
|---|---|---|---|---|
| **F1** | Evidence-Linked Transcripts | **P0 (MVP)** | 1, 2 | Extracted issues link to `start_ms` and `end_ms`; 1-click playback; access logged. |
| **F2** | Consent-First Recording | **P0 (MVP)** | 3, 10 | Multilingual notice; affirmative action (tap/verbal); stored consent record; 1-tap withdrawal. |
| **F3** | Separate Fields (Relevance, Sentiment, Topic, Evidence) | **P0 (MVP)** | 6, 7 | Discrete fields; no party/stance inference by default; original wording preserved. |
| **F4** | Original-Language Preservation | **P0 (MVP)** | 5 | Verbatim original transcript retained; classification runs on original; optional translation. |
| **F5** | Idempotent Offline Queue | **P0 (MVP)** | 11 | Visible states (`RECORDED` -> `QUEUED` -> `UPLOADING` -> `PROCESSED`); client UUID idempotency; survives app kill. |
| **F6** | Evidence Bundle | **P0 (MVP)** | 1, 4 | Audio SHA-256, GPS + accuracy radius, mock flag, timestamps, attestation token, receipt. |
| **F7** | Human Review Queue | **P0 (MVP)** | 9 | Low-confidence / flagged items queued; side-by-side audio & text; edit logs with reason. |
| **F8** | Multi-Signal Fraud-Risk Score | **P1** | 4 | Low/Medium/High risk with specific reason codes; supervisor-only visibility. |
| **F9** | Audio Fingerprinting | **P1** | 2, 4 | Acoustic hashing to detect duplicate/replayed recordings across surveys. |
| **F10** | Verification Callbacks | **P1** | 4, 8 | Consented random re-contact sample workflow with response validation. |
| **F11** | Speaker Separation (Diarization) | **P1** | 2 | Distinct surveyor vs. respondent turns with confidence scores (single-channel robust). |
| **F12** | PII Redaction | **P1** | 3, 10 | Automated masking of names, phone numbers, and voter IDs in transcripts; strictly gated raw audio. |
| **F13** | Accuracy Dashboard | **P1** | 5 | WER by language/noise condition, classification precision/recall, latency percentiles. |
| **F14** | Code-Switching & Local Glossary | **P1** | 5 | Per-segment language identification; editable campaign-specific vocabulary/glossaries. |
| **F15** | Editable Issue Taxonomy | **P1** | 6 | Versioned issue categories and prompt templates configured per campaign. |
| **F16** | Sampling & Weighting Module | **P1** | 8 | Quota tracking by booth/area, post-stratification weights, margin of error, coverage alerts. |
| **F17** | Publication Guardrails | **P1** | 12 | Configurable blackout window blocking export/reporting during pre-poll silent periods. |
| **F18** | Exports & Interoperability | **P1** | 1, 8 | CSV, Excel, ODK/KoboToolbox compatible exports; documented REST API. |

---

## 4. Legal & Regulatory Baseline (DPDP Act 2023 & DPDP Rules 2025)
- **Notice & Consent**: Notice must be itemized, plain-language, available in English or any 8th Schedule Indian language, and clearly state purpose, data collected, retention period, and Data Protection Officer (DPO) contact.
- **Affirmative Action**: No pre-checked boxes; affirmative verbal or physical tap required.
- **Withdrawal Right**: Withdrawal must be as simple as giving consent, triggering verifiable deletion across raw audio, transcripts, and embeddings.
- **Cross-Border Transfer**: Audio/PII transfer to third-party AI providers (e.g., OpenAI US endpoints) must comply with DPDP processor transfer restrictions.

---

## 5. Deck Claim Corrections & Required Vocabulary
| Pitch Deck Claim | Required Objective Phrasing |
|---|---|
| "Zero-Fraud Security" | Multi-signal fraud-risk scoring with measured detection rates |
| "Un-hackable" | Encrypted, access-logged, and independently tested |
| "70% cost reduction" | Target of X% reduction, to be measured in pilot per accepted survey |
| "Data leaks are technically impossible" | Multi-tenant isolation enforced at API, DB, and storage with automated tests |
| "Any country language" | Benchmarked in target languages: (e.g., Hindi, Marathi, English) |
| "Instant" | Typically processed within N seconds (measured) |

