# Migration Risk Register & Mitigation Strategy

## 1. Risk Register

| Risk ID | Component / Area | Risk Description | Severity | Probability | Mitigation Strategy | Status |
| :---: | :--- | :--- | :---: | :---: | :--- | :---: |
| **RSK-01** | **Multi-Tenancy** | Developer forgets `tenant_id` filter on new NestJS query, causing data leak. | Critical | Medium | Implement `TenantScopedRepository` and `TenantIsolationGuard` with `AsyncLocalStorage` ensuring tenant scoping is injected automatically at the ORM layer. | Planned |
| **RSK-02** | **Error Shapes** | NestJS returns `{ "statusCode": 400, "message": [...] }` breaking Flutter error parsing. | High | High | Implement custom `FastApiErrorFilter` and `FastApiValidationPipe` reproducing exact FastAPI 422 `{"detail": [...]}` format (ADR 004). | Planned |
| **RSK-03** | **Audio Checksums** | Difference in streaming chunk hashing produces false SHA-256 mismatch rejections. | High | Low | Real-time hash calculation using Node `crypto.createHash('sha256')` directly over the incoming stream; verified by `02_surveys_and_upload.test.mjs`. | Planned |
| **RSK-04** | **Argon2id Parity** | Hash parameter divergence between Python `passlib[argon2]` and Node `argon2`. | High | Low | Generated `auth_golden_vector.json` proving cryptographic verification interchangeability across both runtimes. | Verified |
| **RSK-05** | **PostgreSQL ENUMs** | TypeORM generates lowercase string column instead of using native PostgreSQL custom types. | Medium | Medium | Captured `migration/db/schema.sql` baseline; TypeORM entities explicitly specify `@Column({ type: 'enum', enumName: 'user_role' })`. | Planned |
| **RSK-06** | **Election Blackout** | Timezone calculation discrepancy fails to enforce RPA 1951 48-hour export block. | High | Low | UTC timestamps strictly enforced across all datetime handling; verified with test vectors in `exports_golden_vector.json`. | Planned |
| **RSK-07** | **PII Redaction** | Regex engine differences in Node (V8) vs Python `re` for Devanagari script honorifics. | High | Low | Multilingual golden vector suite (`pii_redaction_golden_vector.json`) tested across English, Hindi, and Marathi patterns. | Verified |
| **RSK-08** | **Streaming Memory** | Memory spike when uploading maximum allowed 25MB audio file under concurrency. | High | Medium | Multer configured with disk-backed stream buffer; memory ceiling capped at < 60 MB. | Planned |
| **RSK-09** | **Database Schema Sync** | NestJS attempts to mutate production tables on boot. | Critical | Low | Hardcode `synchronize: false` across all TypeORM configs; schema ownership retained by Alembic until cutover (ADR 002). | Verified |
| **RSK-10** | **Rollback Inconsistency** | Data written by NestJS cannot be read by Python in case of rollback. | Critical | Low | Zero DDL changes; both engines use identical column names, types, enums, and JSONB structures. | Verified |

