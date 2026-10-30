# Rollback Runbook and Contingency Protocol

## 1. Overview
This runbook provides step-by-step procedures to revert production traffic from the NestJS backend to the Python FastAPI backend in the event of an unrecoverable failure or trigger violation during the migration window.

---

## 2. Zero Data Loss Invariant
Because both Python and NestJS operate against the identical PostgreSQL database schema without DDL modifications:
- Any survey records, transcripts, classifications, fraud scores, or audit logs inserted by NestJS remain fully valid, readable, and processable by the Python backend.
- Rollback does **NOT** require database restore or point-in-time recovery.
- Reversion is purely a network traffic routing switch.

---

## 3. Step-by-Step Rollback Execution

### Step 1: Trigger Identification & Freeze
- Migration Commander verifies the breached trigger condition (e.g. 5xx spike, database connection exhaustion, or auth anomaly).
- Announce rollback initiation across engineering and operations channels.

### Step 2: Instant Traffic Re-routing (< 60 Seconds)
- Update API Gateway / Load Balancer traffic weights:
  - Route **100%** of traffic to the standby Python backend.
  - Route **0%** of traffic to the NestJS service.
- Verify health checks on the Python backend:
  ```bash
  curl http://localhost:8000/health
  # Expected: {"status": "healthy", "environment": "production", "database": "connected"}
  ```

### Step 3: Validate Mobile & Admin Web Traffic
- Check mobile surveyor submission metrics: verify 201 Created on `POST /api/v1/surveys`.
- Check supervisor review queue: verify 200 OK on `GET /api/v1/oversight/review-queue`.

### Step 4: Isolate NestJS for Forensic Analysis
- Keep NestJS application logs, container traces, and error dumps preserved.
- Inspect application error logs for unhandled exceptions, unmapped entity relations, or memory leaks.

### Step 5: Post-Incident Review & Resolution
- Document the root cause in `migration/RISK_REGISTER.md`.
- Implement a reproducing characterisation test in `migration/characterisation_suite/` to verify the fix before any subsequent rollout attempt.

