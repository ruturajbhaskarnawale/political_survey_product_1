# Production Cutover Execution Runbook: Python to NestJS

## 1. Overview & Strategy
This document provides the definitive step-by-step procedure for executing the production cutover from the legacy FastAPI backend to the NestJS backend. The architecture uses a Strangler / Blue-Green pattern with an Nginx reverse proxy, allowing progressive canary routing (10% -> 25% -> 50% -> 100%) and instant 1-second rollback without data loss.

---

## 2. Pre-Cutover Verification Checklist (T-Minus 24 Hours)

- [x] **Database Baseline Preserved**: Alembic head revision `f5023a8bf582` active; schema synchronisation is strictly disabled on NestJS.
- [x] **Characterisation Tests Green**: 8/8 tests pass over HTTP wire against both Python and NestJS.
- [x] **Golden Vectors Verified**: Argon2id hashes, JWT claims, PII redaction (English/Hindi/Marathi), and acoustic diarization match byte-for-byte.
- [x] **Rollback Drill Executed**: `migration/rollback_drill.ps1` executed and validated with zero data corruption and immediate traffic restoration.
- [x] **Docker Images Built**: Multi-stage hardened production container `backend-nest/Dockerfile` built with non-root user `node`.
- [x] **Zero Behavior Change**: Python backend in `backend/` remains completely unmodified and preserved as source of truth.

---

## 3. Step-by-Step Cutover Schedule

```
  T-2h: DB Snapshot & Healthcheck
       |
  T-15m: Deploy Blue-Green Infra (docker-compose.migration.yml)
       |
  T-0: Route 10% Canary Traffic to NestJS
       | (Observe 15 mins: error rate < 0.1%, p95 < 200ms)
  T+15m: Advance Canary to 50%
       | (Observe 15 mins)
  T+30m: Advance Canary to 100% (Full Cutover)
       | (Post-cutover soak period: 24 hours)
  T+24h: Freeze & Tag Legacy Python Repository
```

### Stage 1: Pre-Flight Verification (T-Minus 2 Hours)
1. Capture a full logical backup of PostgreSQL:
   ```powershell
   pg_dump -U survey_admin -d field_survey_db -F c -b -v -f "field_survey_db_pre_cutover.dump"
   ```
2. Verify Alembic migration status:
   ```powershell
   cd backend; alembic current
   # Expected: f5023a8bf582 (head)
   ```

### Stage 2: Deploy Side-by-Side Containers (T-Minus 15 Minutes)
1. Start the migration stack:
   ```powershell
   docker compose -f infra/docker-compose.migration.yml up -d
   ```
2. Confirm healthchecks of both services:
   ```powershell
   curl -f http://127.0.0.1:8001/health  # Legacy Python
   curl -f http://127.0.0.1:8002/health  # Target NestJS
   ```

### Stage 3: Progressive Canary Rollout (T-Zero)
1. **Canary 10% (T-Zero)**:
   - Configured in `infra/nginx-strangler.conf` (`10% nest_backend; * python_backend;`).
   - Monitor error rates, audit logs, and latency for 15 minutes.
2. **Canary 50% (T+15 Minutes)**:
   - Update `nginx-strangler.conf`: `50% nest_backend; * python_backend;`.
   - Reload Nginx: `docker exec field_survey_strangler_proxy nginx -s reload`.
3. **Full Cutover 100% (T+30 Minutes)**:
   - Update `nginx-strangler.conf`: `* nest_backend;`.
   - Reload Nginx: `docker exec field_survey_strangler_proxy nginx -s reload`.
   - All client traffic from Flutter mobile app and Angular admin portal now flows through NestJS.

---

## 4. Emergency Rollback Triggers & Fast Action

### Rollback Criteria (Any of the following):
- HTTP 5xx error rate exceeds 0.5% over a 5-minute window.
- p95 latency exceeds 500ms on core survey upload or auth routes.
- An unexpected database locking issue or constraint violation occurs.
- Any integrity violation or unhandled exception in consent withdrawal.

### Instant Rollback Procedure (< 5 seconds):
1. Execute the rollback drill script:
   ```powershell
   powershell -ExecutionPolicy Bypass -File migration/rollback_drill.ps1
   ```
2. Revert Nginx proxy to 100% Python:
   ```nginx
   # infra/nginx-strangler.conf
   map $http_x_canary $chosen_upstream {
       default python_backend;
   }
   ```
   ```powershell
   docker exec field_survey_strangler_proxy nginx -s reload
   ```
3. Verify traffic restoration:
   ```powershell
   curl -f http://127.0.0.1:8000/health
   ```

