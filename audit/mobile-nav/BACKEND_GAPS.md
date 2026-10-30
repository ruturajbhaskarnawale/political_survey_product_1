# Backend & API Dependency Matrix

**Status**: Approved Specification (Stage 2)  
**Target Services**: `backend-nest` (NestJS / Prisma) & Legacy Python Backend  

---

## 1. Backend Endpoint Inventory & Mobile Dependency Mapping

Every mobile screen's network dependency is evaluated against what is implemented in `backend-nest` versus what requires new backend work.

| Screen ID | Mobile Screen Name | Required Endpoint | HTTP Method | Implementation Status in `backend-nest` | Action Required for Mobile Integration |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **SCR-SYS-01** | Splash & Startup Gate | `/api/v1/system/version-check` | `GET` | **MISSING** | **Backend Gap**: Create version gate endpoint returning `{ min_version, current_version, force_update, maintenance_mode }`. Mobile falls back to offline operation if unreachable. |
| **SCR-AUTH-02**| Surveyor Login | `/api/v1/auth/login` | `POST` | **EXISTS** ([auth.controller.ts](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/backend-nest/src/modules/auth/auth.controller.ts)) | **Ready for Integration**: Wire `ApiClient` to post `{ email, password }`, store returned `access_token`, `refresh_token`, and parse JWT claims for server-derived `role`. |
| **SCR-AUTH-02**| Token Refresh | `/api/v1/auth/refresh` | `POST` | **EXISTS** ([auth.controller.ts](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/backend-nest/src/modules/auth/auth.controller.ts)) | **Ready for Integration**: Implement Dio `QueuedInterceptor` in `ApiClient` to automatically refresh token on HTTP 401. |
| **SCR-AUTH-04**| Campaign Selection | `/api/v1/campaigns/active` | `GET` | **PARTIAL** ([campaigns.controller.ts](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/backend-nest/src/modules/campaigns/campaigns.controller.ts)) | Needs filter by tenant and surveyor assignment. |
| **SCR-FLOW-01**| Household Assignment | `/api/v1/campaigns/:id/assignments` | `GET` | **MISSING** | **Backend Gap**: Create assignment endpoint returning assigned household list (`target_id`, `address`, `head_of_household`, `target_lat`, `target_lng`, `status`). Mobile falls back to free-form mode if empty. |
| **SCR-FLOW-02**| Consent Statutory Upload | `/api/v1/consent/record` | `POST` | **MISSING** | **Backend Gap**: Create endpoint for statutory consent log with `receipt_reference_code` and encrypted mobile number. |
| **SCR-FLOW-06**| Survey & Audio Upload | `/api/v1/surveys` & `PUT /api/v1/surveys/:id/audio` | `POST` & `PUT` | **EXISTS** ([surveys.controller.ts](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/backend-nest/src/modules/surveys/surveys.controller.ts)) | **Ready for Integration**: Replace legacy multi-part upload with NestJS two-phase protocol: (1) `POST /api/v1/surveys` creates survey record with metadata and SHA-256; (2) `PUT /api/v1/surveys/:id/audio` streams WAV file. |
| **SCR-SURV-01**| Survey List & History | `/api/v1/surveys` | `GET` | **EXISTS** ([surveys.controller.ts](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/backend-nest/src/modules/surveys/surveys.controller.ts)) | **Ready for Integration**: Wire `surveyHistoryProvider` to fetch paginated surveys for active surveyor. |
| **SCR-SURV-02**| Survey Detail | `/api/v1/surveys/:id/detail` | `GET` | **EXISTS** ([surveys.controller.ts](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/backend-nest/src/modules/surveys/surveys.controller.ts)) | **Ready for Integration**: Returns full survey metadata, processing state, and segment classifications. |
| **SCR-SURV-02**| Signed Clip Playback | `/api/v1/surveys/:id/clips/:segment_id` | `GET` | **EXISTS** ([surveys.controller.ts](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/backend-nest/src/modules/surveys/surveys.controller.ts)) | **Ready for Integration**: Wire `just_audio` to stream audio URL returned by this endpoint. |
| **SCR-SURV-02**| Consent Withdrawal | `/api/v1/surveys/:id/withdraw` | `POST` | **EXISTS** ([surveys.controller.ts](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/backend-nest/src/modules/surveys/surveys.controller.ts)) | **Ready for Integration**: Posts withdrawal request and triggers immediate physical audio shredding on cloud storage. |
| **SCR-REV-01** | Supervisor QA Queue | `/api/v1/oversight/review-queue` | `GET` | **EXISTS** ([oversight.controller.ts](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/backend-nest/src/modules/oversight/oversight.controller.ts)) | **Ready for Integration**: Fetches flagged and low-confidence items for supervisor triage. |
| **SCR-REV-02** | QA Correction Submit | `/api/v1/oversight/review/:id/correct` | `POST` | **EXISTS** ([oversight.controller.ts](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/backend-nest/src/modules/oversight/oversight.controller.ts)) | **Ready for Integration**: Posts corrected civic topic and mandatory audit reason. |
| **SCR-REV-03** | Audit Log Sync | `/api/v1/audit/events` | `POST` | **MISSING** | **Backend Gap**: Create batch audit log ingestion endpoint to receive offline mobile operational audit events. |
| **SCR-SURV-02**| Access Log Sync | `/api/v1/evidence/access-logs` | `POST` | **MISSING** | **Backend Gap**: Create endpoint to receive immutable clip playback access logs. |

---

## 2. Sequencing Coordination with Backend Migration

Mobile implementation must **never assume missing endpoints exist**. Development will proceed in two synchronized tracks:

1. **Phase 1-4 Mobile Development (Using Existing NestJS Endpoints)**:
   - Wire mobile auth to `POST /api/v1/auth/login` and `POST /api/v1/auth/refresh`.
   - Wire mobile upload daemon to `POST /api/v1/surveys` and `PUT /api/v1/surveys/:id/audio`.
   - Wire supervisor review to `GET /api/v1/oversight/review-queue` and `POST /api/v1/oversight/review/:id/correct`.
   - Wire withdrawal requests to `POST /api/v1/surveys/:id/withdraw`.
2. **Phase 5 Mobile Development (Coordinated with Backend Migration Plan)**:
   - Backend Team implements:
     - `/api/v1/campaigns/:id/assignments` (Household assignments)
     - `/api/v1/system/version-check` (Version gate)
     - `/api/v1/audit/events` (Audit log batch ingest)
   - Mobile client uses local SQLite mocks until these endpoints are live.

