# Field Pilot Runbook: AI Political Field Survey Engine

## 1. Overview
This runbook provides operational instructions for conducting field pilot surveys with the AI Political Field Survey App and Backend Engine, fully aligned with India's **Digital Personal Data Protection (DPDP) Act 2023** and election compliance guidelines under the **Representation of the People Act 1951 (RPA)**.

---

## 2. Infrastructure Setup & Backend Services

### Prerequisites
- Python 3.11+
- PostgreSQL 16+ (Local service on port 5432 or Docker container)
- MinIO or S3-compatible bucket for encrypted audio storage

### Database Setup & Migrations (PostgreSQL)
1. **Provision PostgreSQL Database**:
   ```sql
   CREATE DATABASE field_survey_db;
   CREATE USER survey_admin WITH ENCRYPTED PASSWORD 'dev_secret_pw_change_me';
   GRANT ALL PRIVILEGES ON DATABASE field_survey_db TO survey_admin;
   ```
2. **Configure `.env`**:
   ```bash
   cp .env.example .env
   # Update DATABASE_URL=postgresql+asyncpg://survey_admin:dev_secret_pw_change_me@localhost:5432/field_survey_db
   ```
3. **Run Alembic Migrations**:
   ```bash
   cd backend
   alembic upgrade head
   ```

### Launching the Backend
```bash
# 1. Install dependencies
cd backend
pip install -r requirements.txt

# 2. Start API Server
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### Health Check Verification
```bash
curl http://localhost:8000/health
# Response: {"status": "healthy", "environment": "dev", "database": "connected"}
```

---

## 3. Surveyor Field Workflow (Mobile App)

1. **Pre-Flight Device Checklist**:
   - Verify battery > 20%.
   - Ensure GPS location services are turned ON (High Accuracy mode).
   - Ensure Developer Options / Mock Location providers are DISABLED (mock locations trigger immediate `MOCK_GPS_DETECTED` fraud flags).

2. **Conducting a Household Interview**:
   - **Step 1: Consent Notice**: Present the DPDP statutory notice in the citizen's preferred language (English, Hindi, or Marathi).
   - **Step 2: Explicit Affirmative Action**: Respondent taps "I Agree / मी सहमत आहे / मैं सहमत हूँ" (or gives explicit recorded verbal confirmation).
   - **Step 3: Visible Recording**: During recording, a prominent pulsating red indicator displays "RECORDING IN PROGRESS".
   - **Step 4: Completion**: On interview completion, the app computes the audio SHA-256 integrity hash, bundles GPS samples, and enqueues the submission into the encrypted local database.

3. **Offline Operation & Synchronization**:
   - In areas without cellular connectivity, submissions safely persist in the `QUEUED` state.
   - Upon reconnecting to Wi-Fi/4G, the sync daemon automatically uploads evidence bundles and verifies SHA-256 hashes on the server.

4. **1-Tap DPDP Consent Withdrawal**:
   - If a respondent asks to withdraw consent, the surveyor or supervisor triggers withdrawal.
   - The system immediately unlinks and shreds physical audio recordings from storage and flags records as withdrawn.

---

## 4. Supervisor Quality Oversight & Audit

1. **Supervisor Review Queue**:
   - Access `GET /api/v1/oversight/review-queue` or open the mobile **Supervisor Review Screen**.
   - Review low-confidence classifications (`< 0.70`), play 1-click evidence clips, and enter corrections with mandatory audit reasons.

2. **Fraud Detection & Verification Callbacks**:
   - High-risk submissions (duplicate audio hashes, implausible travel speed, or mock GPS) are highlighted for stratified callback verification.
   - Supervisors log outcome confirmations or ghost interview disputes.

3. **Election Silent Period (Blackout Window)**:
   - Configure campaign blackout 48 hours before polling closes:
     ```bash
     POST /api/v1/methodology/campaigns/{id}/blackout
     ```
   - All external data exports fail closed with HTTP 403 Forbidden until the window ends.

4. **Data Exports**:
   - Download verified CSV, JSON, or ODK datasets with matching `X-Export-SHA256` integrity headers.

---

## 5. Security & Secret Hygiene
- Ensure `.secrets.baseline` is clean prior to every release:
  ```bash
  detect-secrets scan --baseline .secrets.baseline
  ```
- No AI provider API keys or master credentials reside in the mobile client.

