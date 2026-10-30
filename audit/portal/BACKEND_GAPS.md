# Backend Endpoint Gaps & API Contract Requirements

**Target Integration**: `admin-portal` -> Backend (`FastAPI` current / `NestJS` target migration)  
**Document Status**: Phase 0 Baseline Documentation  
**Rule**: Backend is authoritative. The frontend must not invent endpoints or fabricate data in release builds. All missing capabilities must be documented here and provided via a dedicated dev mock interceptor (`mock.interceptor.ts`) during Phase 3, tagged as `"awaiting backend"`.

---

## 1. Summary of Endpoint Deficiencies

| Functional Area | Current Backend Support | Gap Description | Priority |
|:---|:---:|:---|:---:|
| **Survey Explorer & List** | `POST /api/v1/surveys` only | Missing server-side paged survey query with multi-filtering | **P0 (Critical)** |
| **Survey Detail & Telemetry** | `GET /surveys/{id}/results` | Missing full survey telemetry (GPS radius, mock flag, diarized turns, consent record) | **P0 (Critical)** |
| **Audio Streaming** | `GET /surveys/{id}/clips/{seg}` | Missing full audio streaming / presigned URL endpoint for waveform player | **P0 (Critical)** |
| **Election Blackout Schedule** | `POST .../blackout` only | Missing `GET` endpoint to query active blackout window and schedule status | **P0 (Critical)** |
| **Audit Log Query** | None | Missing immutable audit log querying endpoint for compliance | **P1 (High)** |
| **Surveyor Team Management** | None | Missing surveyor listing, device tracking, and performance statistics | **P1 (High)** |
| **Consent & Withdrawal Ops** | `POST /{id}/withdraw` only | Missing consent refusal statistics, withdrawal queue, and purge reports | **P1 (High)** |
| **Taxonomy Versioning & Diff** | `GET/POST .../taxonomy` | Missing taxonomy semantic version history and diff comparison | **P2 (Medium)** |
| **Glossary CRUD** | `GET/POST .../glossary` | Missing single term DELETE/PATCH and CSV import/export | **P2 (Medium)** |
| **Asynchronous Exports** | Sync `GET .../export` only | Missing background export job queue (`POST /export/jobs`) and export history | **P2 (Medium)** |
| **System Health & Observability** | Basic `/health` only | Missing AI pipeline stage queue counts, failure metrics, and tenant costs | **P2 (Medium)** |
| **Real-time Event Stream** | None | Missing Server-Sent Events (SSE) or WebSocket stream for live dashboard updates | **P3 (Low)** |

---

## 2. Detailed API Contract Specifications for Missing Endpoints

### 2.1 Survey Explorer: List Surveys with Multi-Filtering
* **Proposed Signature**: `GET /api/v1/surveys`
* **Query Parameters**:
  ```
  page: int = 1
  page_size: int = 25 (max 100)
  campaign_id: str
  start_date: Optional[datetime]
  end_date: Optional[datetime]
  booth_id: Optional[str]
  surveyor_id: Optional[str]
  risk_level: Optional[Literal['low', 'medium', 'high']]
  review_status: Optional[Literal['pending', 'needs_review', 'verified', 'disputed']]
  language: Optional[str]
  sort_by: str = "created_at"
  sort_order: Literal['asc', 'desc'] = "desc"
  ```
* **Response Schema**:
  ```json
  {
    "items": [
      {
        "survey_id": "srv-982104",
        "campaign_id": "camp-alpha-1",
        "surveyor_id": "usr-012",
        "surveyor_name": "Ramesh Patil",
        "booth_id": "booth-104",
        "created_at": "2026-10-29T08:30:00Z",
        "duration_seconds": 184,
        "language": "mr",
        "topics": ["Water Supply", "Roads"],
        "sentiment": "negative",
        "relevance": "political",
        "confidence": 0.88,
        "fraud_risk": "low",
        "review_status": "verified",
        "has_consent": true
      }
    ],
    "total": 1420,
    "page": 1,
    "page_size": 25,
    "total_pages": 57
  }
  ```

---

### 2.2 Survey Detail: Full Evidence & Diarization Bundle
* **Proposed Signature**: `GET /api/v1/surveys/{survey_id}/detail`
* **Response Schema**:
  ```json
  {
    "survey_id": "srv-982104",
    "campaign_id": "camp-alpha-1",
    "audio": {
      "stream_url": "/api/v1/surveys/srv-982104/audio-stream",
      "sha256_hash": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      "duration_seconds": 184.2,
      "format": "audio/wav"
    },
    "telemetry": {
      "latitude": 19.0760,
      "longitude": 72.8777,
      "accuracy_radius_meters": 4.5,
      "is_mock_location": false,
      "device_model": "Samsung Galaxy M14",
      "app_version": "1.2.0"
    },
    "consent": {
      "consent_id": "cns-89123",
      "given_at": "2026-10-29T08:29:45Z",
      "language": "mr",
      "notice_version": "v1.3",
      "has_recontact_consent": true,
      "status": "active"
    },
    "transcript_turns": [
      {
        "turn_id": "trn-1",
        "speaker": "surveyor",
        "start_ms": 0,
        "end_ms": 3200,
        "original_text": "नमस्कार, मी एका जनमत चाचणीसाठी आलो आहे.",
        "translation": "Hello, I have come for a public opinion survey."
      },
      {
        "turn_id": "trn-2",
        "speaker": "respondent",
        "start_ms": 3500,
        "end_ms": 8400,
        "original_text": "आमच्या गल्लीत पाणी दोन दिवसांतून एकदाच येतंय.",
        "translation": "In our lane, water comes only once every two days.",
        "classification": {
          "topic": "Water Supply",
          "relevance": "political",
          "sentiment": "negative",
          "confidence": 0.94
        }
      }
    ],
    "fraud_evaluation": {
      "level": "low",
      "reasons": [],
      "computed_at": "2026-10-29T08:32:00Z"
    },
    "review_history": []
  }
  ```

---

### 2.3 Audio Streaming Endpoint
* **Proposed Signature**: `GET /api/v1/surveys/{survey_id}/audio-stream`
* **Headers**: Supports HTTP Range headers (`Range: bytes=0-`) for instant waveform scrubbing and playback in modern browsers.
* **Audit Enforcement**: The endpoint must record an entry in the tenant's `AccessLog` (stating `actor_id`, `survey_id`, timestamp) whenever raw citizen audio is streamed.

---

### 2.4 Election Silent Period: Blackout Schedule Query
* **Proposed Signature**: `GET /api/v1/methodology/campaigns/{campaign_id}/blackout`
* **Response Schema**:
  ```json
  {
    "campaign_id": "camp-alpha-1",
    "is_active": false,
    "blackout_start": "2026-11-18T18:00:00Z",
    "blackout_end": "2026-11-20T18:00:00Z",
    "statutory_reference": "Representation of the People Act 1951, Section 126",
    "set_by_user_id": "usr-admin-01",
    "updated_at": "2026-10-28T14:00:00Z"
  }
  ```

---

### 2.5 Immutable Audit Log Query
* **Proposed Signature**: `GET /api/v1/oversight/audit-logs`
* **Query Parameters**:
  ```
  page: int = 1
  page_size: int = 50
  actor_id: Optional[str]
  action_type: Optional[str] (e.g. "correction", "export", "audio_play", "blackout_toggle")
  from_date: Optional[datetime]
  to_date: Optional[datetime]
  ```
* **Response Schema**:
  ```json
  {
    "items": [
      {
        "log_id": "aud-10923",
        "actor_id": "usr-sup-01",
        "actor_name": "Supervisor Alpha",
        "action": "CORRECTION_SUBMITTED",
        "target_entity": "classification",
        "target_id": "cls-4401",
        "details": {
          "field": "topic",
          "old_value": "Water Supply",
          "new_value": "Roads & Infrastructure",
          "reason": "Respondent mentioned road damage explicitly"
        },
        "ip_address": "192.168.1.45",
        "created_at": "2026-10-29T10:15:00Z"
      }
    ],
    "total": 310
  }
  ```

---

### 2.6 Surveyor Management & Team Analytics
* **Proposed Signature**: `GET /api/v1/surveyors`
* **Query Parameters**: `campaign_id: str, team_id: Optional[str]`
* **Response Schema**:
  ```json
  {
    "surveyors": [
      {
        "surveyor_id": "srv-01",
        "full_name": "Sunil Gavaskar",
        "email": "sunil@field.com",
        "status": "active",
        "assigned_booths": ["Booth 101", "Booth 102"],
        "total_surveys": 84,
        "flags_count": 1,
        "last_active": "2026-10-29T15:20:00Z",
        "device_info": "Samsung SM-M146B (Android 14)"
      }
    ]
  }
  ```

---

### 2.7 Consent & Privacy Center Statistics & Withdrawal Queue
* **Proposed Signatures**:
  * `GET /api/v1/consent/stats?campaign_id={id}`: Returns total consented, refusal rate, recontact consent percentage.
  * `GET /api/v1/consent/withdrawals?campaign_id={id}`: Returns list of pending or executed citizen withdrawal requests under DPDP Act 2023 § 6.
  * `POST /api/v1/consent/withdrawals/{withdrawal_id}/verify-purge`: Returns cryptographic proof of data deletion.

---

### 2.8 System Health & Pipeline Stage Metrics
* **Proposed Signature**: `GET /api/v1/health/pipeline`
* **Response Schema**:
  ```json
  {
    "queue_depth": 4,
    "stages": {
      "audio_upload": { "active": 0, "failed_last_hour": 0 },
      "transcription": { "active": 2, "avg_duration_sec": 4.1 },
      "classification": { "active": 1, "avg_duration_sec": 1.2 },
      "fraud_eval": { "active": 1, "avg_duration_sec": 0.3 }
    },
    "cost_tracking_usd": {
      "transcription_whisper": 4.20,
      "classification_llm": 1.85,
      "total_month": 34.50
    }
  }
  ```

---

## 3. Sequencing with Backend Migration Plan (Python FastAPI -> NestJS)

The project architecture roadmap defines a gradual Strangler Fig migration from the legacy Python service to the TypeScript/NestJS core (`backend-nest`). The missing frontend endpoints must be sequenced systematically:

```mermaid
flowchart LR
    subgraph Python FastAPI (Current)
        P1["Implement GET /surveys, GET /surveys/{id}/detail"]
        P2["Implement GET /blackout query"]
        P3["Implement GET /oversight/audit-logs"]
    end

    subgraph NestJS Target (Migration)
        N1["AuthModule & TenantContextModule"]
        N2["SurveyModule with Server-Paging"]
        N3["Health & Observability Module"]
        N4["SSE Notification Gateway"]
    end

    P1 -.->|Phase 3 Migration| N2
    P2 -.->|Phase 3 Migration| N2
    P3 -.->|Phase 3 Migration| N1
```

1. **Immediate Term (Phase 3 Frontend)**:
   * Build the Angular features against strongly typed client interfaces.
   * Enable `mock.interceptor.ts` in dev mode with realistic, non-fabricated mock generators.
   * Add prominent visual badge: `"AWAITING BACKEND ENDPOINT"` on unintegrated modules in dev builds.
2. **NestJS Direct Implementation**:
   * New modules like `SurveyorModule`, `AuditLogModule`, and `HealthModule` should be built directly in `backend-nest` to avoid throwaway Python code.

