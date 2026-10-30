# Golden API & Behaviour Parity Contract

## 1. Serialization & Protocol Rules

| Aspect | Specification | Rationale & Client Compatibility |
| :--- | :--- | :--- |
| **Date & Time Format** | ISO 8601 with UTC timezone offset: `YYYY-MM-DDTHH:MM:SS.mmmmmm+00:00` or `...Z` | Required by Dart `DateTime.parse()` and Angular date pipes |
| **Identifier Format** | `UUIDv4` strings or prefixed slugs (e.g. `camp-alpha-1`, `srv-101`) up to 64 chars | Matches mobile offline client-generated idempotency keys |
| **Null vs. Omitted** | Nullable fields with no value MUST be serialized as explicit `null` (e.g. `"target_area": null`), never omitted | Prevents Dart null-assertion crashes on deserialization |
| **Enum Values** | UPPERCASE strings for states (`DRAFT`, `UPLOADED`, `PROCESSED`, `WITHDRAWN`, `PURGED`); lowercase for roles (`surveyor`, `supervisor`, `analyst`, `admin`) | Matches TypeScript & Dart client-side Enum declarations |
| **Error Format** | Validation errors return status **422** with `{"detail": [{"loc": [...], "msg": "...", "type": "..."}]}`.<br>HTTP errors return `{"detail": "error message"}` | Guarantees zero breakage for Flutter exception handling |

---

## 2. Python Test Baseline & Test-to-Jest Mapping

The baseline test suite (`backend/tests`) executed on Python 3.11 with **24/24 passing tests (100% pass rate)**.

| # | Python Test Name | Assertions & Behaviors Verified | Target Jest E2E Spec | Status |
| :-: | :--- | :--- | :--- | :---: |
| 1 | `test_auth_login_success` | Valid credentials return JWT access + refresh tokens containing `sub`, `tenant_id`, and `role`. | `test/auth.e2e-spec.ts` | **Mapped** |
| 2 | `test_auth_login_invalid_password` | Invalid password returns 401 Unauthorized with detail message. | `test/auth.e2e-spec.ts` | **Mapped** |
| 3 | `test_campaign_creation_role_guard` | Surveyor role cannot create campaigns (403 Forbidden); Admin can create (201 Created). | `test/auth.e2e-spec.ts` | **Mapped** |
| 4 | `test_cross_tenant_survey_isolation` | Cross-tenant access attempts return 404 Fail-Closed across upload, streaming, and withdrawal. | `test/tenant-isolation.e2e-spec.ts` | **Mapped** |
| 5 | `test_campaign_list_tenant_isolation` | `GET /campaigns` strictly isolates records to caller's authenticated tenant. | `test/tenant-isolation.e2e-spec.ts` | **Mapped** |
| 6 | `test_survey_creation_idempotency` | Duplicate client-generated `survey_id` returns existing survey without orphan rows. | `test/surveys.e2e-spec.ts` | **Mapped** |
| 7 | `test_audio_sha256_hash_mismatch_rejected` | Upload aborts with 400 if computed SHA-256 does not match `X-Content-SHA256` header. | `test/surveys.e2e-spec.ts` | **Mapped** |
| 8 | `test_audio_invalid_magic_bytes_rejected` | Upload aborts with 400 if file has `.wav` extension but contains fake or non-audio bytes. | `test/surveys.e2e-spec.ts` | **Mapped** |
| 9 | `test_consent_withdrawal_purges_audio` | 1-tap withdrawal sets state `WITHDRAWN` and immediately deletes physical audio from storage. | `test/surveys.e2e-spec.ts` | **Mapped** |
| 10 | `test_end_to_end_ai_processing_and_evidence_linking` | Whisper STT, diarization, and classification results are linked with exact segment millisecond ranges. | `test/pipeline.e2e-spec.ts` | **Mapped** |
| 11 | `test_fraud_mock_gps_detected_triggers_high_risk` | Telemetry with `is_mock=True` immediately triggers `MOCK_GPS_DETECTED` and high risk score. | `test/integrity.e2e-spec.ts` | **Mapped** |
| 12 | `test_fraud_duplicate_audio_hash_collision` | Re-using identical audio hash across multiple surveys flags `DUPLICATE_AUDIO_HASH` collision. | `test/integrity.e2e-spec.ts` | **Mapped** |
| 13 | `test_verification_callbacks_sampling_and_outcome` | Stratified random callback generator samples surveys and logs supervisor phone confirmations. | `test/integrity.e2e-spec.ts` | **Mapped** |
| 14 | `test_pii_redaction_pipeline_masks_identifiers` | Aadhaar, mobile numbers, emails, and voter IDs are masked with token placeholders. | `test/privacy.e2e-spec.ts` | **Mapped** |
| 15 | `test_speaker_diarization_identifies_interviewer_and_citizen` | Audio segments are partitioned into interviewer question turns and citizen response turns. | `test/pipeline.e2e-spec.ts` | **Mapped** |
| 16 | `test_end_to_end_transcript_pii_redaction_endpoint` | `POST /integrity/surveys/{id}/redact-pii` updates transcript with redacted text. | `test/privacy.e2e-spec.ts` | **Mapped** |
| 17 | `test_supervisor_review_queue_and_correction_logging` | Low-confidence inferences (`<0.70`) enter review queue; supervisor edits create immutable audit events. | `test/oversight.e2e-spec.ts` | **Mapped** |
| 18 | `test_automated_retention_purge_job` | Retention job purges audio older than 30 days and transcripts older than 180 days. | `test/oversight.e2e-spec.ts` | **Mapped** |
| 19 | `test_accuracy_dashboard_metrics` | Returns WER/CER ground-truth benchmark metrics, latency distribution, and classification accuracy. | `test/methodology.e2e-spec.ts` | **Mapped** |
| 20 | `test_campaign_glossary_management` | Uploads and manages campaign-specific political glossaries for speech recognition tuning. | `test/methodology.e2e-spec.ts` | **Mapped** |
| 21 | `test_editable_taxonomy_versioning` | Updates campaign classification taxonomies and tracks taxonomy version history. | `test/methodology.e2e-spec.ts` | **Mapped** |
| 22 | `test_sampling_quotas_and_post_stratification_weighting` | Computes demographic quota achievements and margin of error across target wards. | `test/methodology.e2e-spec.ts` | **Mapped** |
| 23 | `test_publication_blackout_guardrail_blocks_export` | Enforces RPA 1951 48-hour election blackout, failing closed with 403 Forbidden. | `test/methodology.e2e-spec.ts` | **Mapped** |
| 24 | `test_multi_format_exports_with_sha256_manifest` | Streams CSV, JSON, and ODK exports with cryptographic `X-Export-SHA256` header. | `test/methodology.e2e-spec.ts` | **Mapped** |

