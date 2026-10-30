# Production Cutover Strategy: Blue-Green & Strangler Migration

## 1. Overview
This document specifies the blue-green cutover and shadow-traffic protocol to transition API traffic from the Python backend (FastAPI) to the NestJS (TypeScript) backend without downtime, data loss, or regression in client behavior.

---

## 2. Shared Database Compatibility Invariant
Both Python and NestJS backends will connect to the **same PostgreSQL 16+ production database instance** during the transition window:
- **Schema Frozen**: No DDL operations or column alterations occur during the rollout window.
- **TypeORM Synchronize OFF**: NestJS runs with `synchronize: false`.
- **JWT Cryptographic Interchangeability**: Both backends share the identical `JWT_SECRET_KEY` and algorithm (`HS256`). A token issued by Python can be consumed by NestJS, and vice versa.
- **Argon2id Hash Compatibility**: Both backends verify user passwords using identical Argon2id parameters.

---

## 3. Four-Stage Strangler Rollout Protocol

```mermaid
flowchart LR
    A["Stage 0: Dual Deploy & Shadow Traffic<br/>(100% Python Active, 100% Shadow to Nest)"] --> B["Stage 1: Read-Only Canary<br/>(10% NestJS Canary Traffic)"]
    B --> C["Stage 2: Full Traffic Shift<br/>(50% -> 100% NestJS)"]
    C --> D["Stage 3: Soak & Python Standby<br/>(14-Day Python Standby Period)"]
```

### Stage 0: Shadow Traffic & Discrepancy Diffing (0% Public Traffic)
- An API gateway or reverse proxy (e.g. Nginx, Envoy, or Traefik) mirrors incoming requests to the NestJS staging service.
- Responses from Python are returned to the client; responses from NestJS are captured and asynchronously diffed against Python responses.
- Parity criteria:
  - Identical HTTP status codes.
  - Identical JSON response body keys, types, and error shapes (excluding dynamic timestamps and UUIDs).

### Stage 1: Read-Only Canary (10% Traffic)
- Route 10% of read traffic (`GET /health`, `GET /api/v1/campaigns`, `GET /api/v1/surveys/:id/results`) to NestJS.
- Monitor error rates, latency (p95 < 15ms), and database connection pool saturation.

### Stage 2: Incremental Write Traffic Shift
- **Canary 25%**: Route mobile surveyor uploads and survey registrations.
- **Canary 50%**: Route AI processing triggers and supervisor review queues.
- **Canary 100%**: All API traffic served by NestJS.

### Stage 3: Soak Period & Standby
- Python backend remains deployed in standby mode (0% traffic) for a 14-day soak period.
- If no critical anomalies occur, Python is formally retired and decommissioned.

---

## 4. Automatic Rollback Trigger Conditions
Immediate automatic rollback to Python occurs if any of the following triggers are breached:
1. **5xx Error Rate**: Aggregate 5xx response rate on NestJS exceeds 0.5% over a 5-minute rolling window.
2. **Authentication Failure Spike**: Unexpected 401 Unauthorized spikes (> 2% above baseline).
3. **Audio Upload Hash Mismatches**: Unexplained SHA-256 integrity failures on genuine audio payloads.
4. **Latency Regression**: Median response latency (p50) on core endpoints exceeds 3x baseline (> 50ms).
5. **Database Deadlocks / Connection Exhaustion**: Connection pool utilization > 90% or PostgreSQL deadlock alerts.

