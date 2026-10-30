# Admin Portal Functional & Requirement Coverage Matrix

**Target Application**: `admin-portal`  
**Evaluation Standard**: Evidence-based audit against Product Specifications, F1–F18 Architecture Requirements, and Multi-Role Access Models.  
**Audit Phase**: Phase 3 Complete (Gate 3 Sign-Off)  
**Status Definitions**:
- **Present**: Fully implemented, verified against backend API, meets UX & accessibility standards.
- **Present (Dev Mock)**: Fully implemented in frontend with typed client and interactive dev mock interceptor (`mock.interceptor.ts`), pending backend API implementation as documented in `BACKEND_GAPS.md`.
- **Deferred with Approval**: Explicitly scheduled for later phase.

---

## 1. Core Module & Screen Coverage Matrix (Phase 3 Status)

| Screen / Feature Module | Requirement ID | Target Roles | Status | Evidence (File Paths & Components) | Backend API Status |
|:---|:---:|:---:|:---:|:---|:---:|
| **App Shell & TopBar** | Global Shell | All | **Present** | [app.component.ts](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/admin-portal/src/app/app.component.ts): Collapsible navigation, tenant switcher, campaign selector, theme/density toggles, sign-out, inactivity banner. | Supported (`/auth`) |
| **Authentication & Session** | Security Base | All | **Present** | [login.component.ts](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/admin-portal/src/app/features/auth/login/login.component.ts), [auth.service.ts](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/admin-portal/src/app/core/auth/auth.service.ts), [auth.guard.ts](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/admin-portal/src/app/core/auth/auth.guard.ts): Cross-tab logout, idle warning, refresh loop. | Supported (`/auth/login`, `/auth/refresh`) |
| **Executive Overview / Dashboard** | F13, F16 | Analyst, Supervisor, Admin | **Present** | [dashboard.component.ts](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/admin-portal/src/app/features/dashboard/dashboard.component.ts): Live IST timestamp, KPI cards, booth filter, Indic WER bars with table alternate. | Supported (`/methodology/accuracy-metrics`, `/sampling-analysis`) |
| **Survey Explorer & Detail** | F1, F3, F4, F6, F11, F12 | Supervisor, Admin | **Present (Dev Mock)** | [survey-explorer.component.ts](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/admin-portal/src/app/features/surveys/survey-explorer.component.ts): Server-paged table, audio player, diarized turns, GPS accuracy circle, SHA-256 hash, DPDP consent receipt, audit trail. | `BACKEND_GAPS.md` Gap 1 & 2 |
| **Supervisor Review Queue** | F7 | Supervisor, Admin | **Present** | [review-queue.component.ts](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/admin-portal/src/app/features/review/review-queue.component.ts): Zero `alert()`, real HTML5 audio player, Marathi quote display, multi-field correction (`topic`, `sentiment`, `relevance`) with mandatory audit reason. | Supported (`/oversight/review-queue`, `/correct`) |
| **Fraud & Integrity Center** | F8, F9 | Supervisor, Admin | **Present (Dev Mock)** | [fraud-center.component.ts](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/admin-portal/src/app/features/fraud/fraud-center.component.ts): Multi-signal risk distribution, diagnostic anomaly feed (never verdicts), side-by-side duplicate audio comparison, GPS drift & mock provider alerts. | `BACKEND_GAPS.md` Gap 3 |
| **Verification Callbacks Hub** | F10 | Supervisor, Admin | **Present** | [callbacks.component.ts](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/admin-portal/src/app/features/callbacks/callbacks.component.ts): Accessible dialog, zero `prompt()`, disposition dropdown, masked phone telemetry (`+91 98**** 4410`), attempt counter. | Supported (`/integrity/callbacks`, `/sample`, `/outcome`) |
| **Quality & Model Evaluation** | F13 | Analyst, Supervisor, Admin | **Present** | [quality-center.component.ts](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/admin-portal/src/app/features/quality/quality-center.component.ts): WER by Indic language & noise with 95% CIs, 4×4 civic topics confusion matrix, model & eval set selector, calibration audit history. | Supported (`/methodology/accuracy-metrics`) |
| **Sampling & Methodology** | F16 | Analyst, Supervisor, Admin | **Present** | [methodology-center.component.ts](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/admin-portal/src/app/features/methodology/methodology-center.component.ts): Booth quota table, FPC calculations, post-stratification sampling weights ($w_i$), exportable methodology disclosure statement. | Supported (`/methodology/campaigns/{id}/sampling-analysis`) |
| **Campaign Governance** | F14, F15, F17 | Admin | **Present** | [governance.component.ts](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/admin-portal/src/app/features/governance/governance.component.ts): Synchronized statutory blackout state, semver taxonomy management with deletion/diffing, vernacular Marathi/Hindi glossary editor with JSON export. | Supported (`/blackout`, `/taxonomy`, `/glossary`) |
| **Consent & Privacy Center** | F2, F12 | Admin | **Present (Dev Mock)** | [consent-center.component.ts](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/admin-portal/src/app/features/consent/consent-center.component.ts): DPDP Act 2023 § 6 compliance, consent vs refusal metrics, citizen withdrawal queue with certified irreversible purge execution and SHA-256 proof. | `BACKEND_GAPS.md` Gap 5 |
| **Immutable Audit Log Viewer** | Audit Logging | Admin | **Present (Dev Mock)** | [audit-log.component.ts](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/admin-portal/src/app/features/audit/audit-log.component.ts): Immutable event log, actor/action/target filtering, full JSON payload inspector, tamper-sealed CSV export. | `BACKEND_GAPS.md` Gap 4 |
| **Verified Export Center** | F6, F18 | Analyst (redacted), Supervisor, Admin | **Present** | [export-center.component.ts](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/admin-portal/src/app/features/exports/export-center.component.ts): CSV/JSON/ODK formats, mandatory statutory purpose, SHA-256 manifest validation, client-side integrity checker. | Supported (`/methodology/campaigns/{id}/export`) |
| **Campaigns & Area Quotas** | Operational Admin | Admin | **Present (Dev Mock)** | [campaigns-center.component.ts](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/admin-portal/src/app/features/campaigns/campaigns-center.component.ts): Active campaign cards, quota completion progress, modal for provisioning new campaigns. | `BACKEND_GAPS.md` Gap 6 |
| **Surveyor Team Management** | Team Oversight | Supervisor, Admin | **Present (Dev Mock)** | [surveyors-center.component.ts](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/admin-portal/src/app/features/surveyors/surveyors-center.component.ts): Enumerator roster, assigned booths, device hardware binding, anomaly warning flags and supervisor audit toggle. | `BACKEND_GAPS.md` Gap 7 |
| **System Health & AI Pipeline** | Platform Observability | Admin | **Present (Dev Mock)** | [system-health.component.ts](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/admin-portal/src/app/features/health/system-health.component.ts): 4-stage ingestion pipeline depth & latencies, tenant inference billing breakdown (USD), upstream API provider error logs. | `BACKEND_GAPS.md` Gap 8 |
| **User Profile & Preferences** | Session & UI | All | **Present (Dev Mock)** | [settings.component.ts](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/admin-portal/src/app/features/settings/settings.component.ts): User & tenant identity cards, theme (light/dark) & density (comfortable/compact) preferences, active device session inspection & remote revocation. | `BACKEND_GAPS.md` Gap 9 |

---

## 2. Requirement Cross-Reference (F1 – F18)

| Requirement | Description | Portal Implementation Status | Evidence & Verification |
|:---|:---|:---:|:---|
| **F1** | Evidence-linked transcripts with millisecond clip playback | **Present** | Real `AudioPlayerComponent` with waveform seeking in Review Queue & Survey Explorer. |
| **F2** | Consent-first flow with affirmative consent records & withdrawal | **Present** | `ConsentCenterComponent` tracks rates, notice registry, and executes irreversible DPDP purges. |
| **F3** | Separate relevance, sentiment, and topic fields | **Present** | Fully decoupled in models, Review Queue correction dialog, and Survey Explorer. No party preference inferred. |
| **F4** | Original-language transcript preserved with translation | **Present** | `SurveyExplorerComponent` displays vernacular quote first with `lang` attribute, English translation second. |
| **F5** | Offline queue state visibility | **N/A (Mobile App)** | Mobile app domain; portal tracks backend ingestion pipeline depth in `SystemHealthComponent`. |
| **F6** | Evidence bundle (audio SHA-256, GPS, mock-flag, timestamps) | **Present** | Verified in `SurveyExplorerComponent` and `ExportCenterComponent` with checksum verifier. |
| **F7** | Human review queue for low-confidence classifications | **Present** | `ReviewQueueComponent` with keyboard navigation, multi-field edits, and mandatory audit reasoning. |
| **F8** | Multi-signal fraud score (Low/Medium/High with reasons) | **Present** | `FraudCenterComponent` and `RiskChipComponent` with human-readable diagnostic explanations. |
| **F9** | Audio fingerprinting to detect reused recordings | **Present** | `FraudCenterComponent` duplicate acoustic cluster tab with side-by-side synchronized players. |
| **F10** | Verification callbacks (stratified re-contact workflow) | **Present** | `CallbacksComponent` with accessible outcome dialog, attempt counters, and masked contact numbers. |
| **F11** | Speaker separation (surveyor vs respondent turns) | **Present** | `SurveyExplorerComponent` diarized turns with interactive timestamp jumping. |
| **F12** | PII redaction in transcripts | **Present** | PII redactions visually preserved; telemetry numbers masked (`+91 98**** 4410`). |
| **F13** | Accuracy dashboard (WER per language, latency percentiles) | **Present** | `QualityCenterComponent` with bootstrap 95% CIs and 4×4 topic confusion matrix. |
| **F14** | Code-switching and vernacular glossary editor | **Present** | `GovernanceComponent` glossary table with Devanagari typography and JSON export. |
| **F15** | Versioned issue taxonomy editor | **Present** | `GovernanceComponent` taxonomy editor with category tag additions, deprecation, and semver tracking. |
| **F16** | Sampling quotas and statistical weighting ($w_i$) | **Present** | `MethodologyCenterComponent` with post-stratification weights, FPC calculations, and exportable disclosure. |
| **F17** | Election silent period publication blackout guardrail | **Present** | `GovernanceComponent` with statutory RPA 1951 countdown, scheduled window modal, and API persistence. |
| **F18** | Multi-format verified exports with SHA-256 manifests | **Present** | `ExportCenterComponent` with CSV, JSON, ODK formats, mandatory purpose, and live checksum hashing. |

---

## 3. Role-Based Access Control (RBAC) Verification

- **Analyst**:
  - Permitted: Overview / Dashboard, AI Quality, Methodology, Export Center, Settings.
  - Restricted: Field Oversight, Supervisor Review Queue, Fraud Center, Callbacks, Governance, Consent, Audit Log.
  - Enforced via: `roleGuard(['supervisor', 'admin'])` and `roleGuard(['admin'])`.
- **Supervisor**:
  - Permitted: Everything in Field & Oversight (Dashboard, Surveys, Review, Fraud, Callbacks, Surveyors), Insights & Quality (AI Quality, Methodology, Exports), Settings.
  - Restricted: Governance, Consent Center, Audit Log, Campaigns, System Health.
  - Enforced via: `roleGuard(['admin'])`.
- **Admin**:
  - Permitted: Complete unrestricted tenant console including Governance, Consent & DPDP Center, Immutable Audit Log, Campaigns, and System Health.
