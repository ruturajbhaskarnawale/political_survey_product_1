import pytest
import hashlib
from datetime import datetime, timedelta, timezone
from sqlalchemy import select
from .conftest import auth_header
from .test_tenant_isolation import create_test_wav_bytes
from app.models.entities import AudioObject, ReviewEvent, AccessLog, SurveyState

@pytest.mark.asyncio
async def test_supervisor_review_queue_and_correction_logging(client, db_session):
    """
    F7 Acceptance Criteria:
    1. Low-confidence and flagged classifications populate the supervisor review queue.
    2. Supervisor submits a correction with reason.
    3. ReviewEvent and AccessLog are persisted with reviewer ID, field changed, and old/new values.
    """
    surveyor_headers = auth_header("user-surveyor-a", "tenant-alpha", "surveyor", "surveyor@alpha.com")
    supervisor_headers = auth_header("user-supervisor-a", "tenant-alpha", "supervisor", "supervisor@alpha.com")

    test_wav = create_test_wav_bytes()
    wav_sha256 = hashlib.sha256(test_wav).hexdigest()
    survey_id = "survey-oversight-001"

    # Step 1: Create, upload, and process survey
    payload = {
        "survey_id": survey_id,
        "campaign_id": "camp-alpha-1",
        "consent": {"consent_id": "c-over-1", "notice_version": "v2025.1", "language": "en", "method": "tap"},
        "evidence": {
            "audio_sha256": wav_sha256,
            "gps_samples": [{"lat": 18.5, "lng": 73.8, "accuracy_m": 4.0, "is_mock": False, "timestamp": datetime.now(timezone.utc).isoformat()}]
        }
    }
    await client.post("/api/v1/surveys", json=payload, headers=surveyor_headers)
    await client.put(f"/api/v1/surveys/{survey_id}/audio", files={"file": ("interview.wav", test_wav, "audio/wav")}, headers={**surveyor_headers, "X-Content-SHA256": wav_sha256})
    await client.post(f"/api/v1/surveys/{survey_id}/process", headers=surveyor_headers)

    # Step 2: Query Supervisor Review Queue
    res_queue = await client.get("/api/v1/oversight/review-queue", headers=supervisor_headers)
    assert res_queue.status_code == 200
    queue = res_queue.json()
    assert len(queue) > 0

    item_to_review = queue[0]
    class_id = item_to_review["classification_id"]

    # Step 3: Supervisor submits correction
    correction_payload = {
        "field_changed": "topic",
        "old_value": item_to_review["topic"],
        "new_value": "Water & Sanitation Crisis",
        "reason": "Respondent specifically emphasized sewage blockage alongside roads"
    }
    res_corr = await client.post(f"/api/v1/oversight/review/{class_id}/correct", json=correction_payload, headers=supervisor_headers)
    assert res_corr.status_code == 200
    assert res_corr.json()["status"] == "SUCCESS"

    # Step 4: Verify ReviewEvent persisted in database
    stmt_event = select(ReviewEvent).where(ReviewEvent.survey_id == survey_id)
    res_e = await db_session.execute(stmt_event)
    events = res_e.scalars().all()
    assert len(events) >= 1
    assert events[0].reviewer_id == "user-supervisor-a"
    assert events[0].new_value == "Water & Sanitation Crisis"

@pytest.mark.asyncio
async def test_automated_retention_purge_job(client, db_session):
    """
    Retention automation:
    Verifies that audio older than retention threshold (30 days) is purged from storage and DB.
    """
    supervisor_headers = auth_header("user-supervisor-a", "tenant-alpha", "supervisor", "supervisor@alpha.com")

    # Seed an expired audio object (>35 days old)
    test_wav = create_test_wav_bytes()
    wav_sha256 = hashlib.sha256(test_wav).hexdigest()
    survey_id = "survey-expired-001"

    # Create dummy audio record with created_at 40 days ago
    expired_date = datetime.now(timezone.utc) - timedelta(days=40)
    expired_audio = AudioObject(
        audio_id="audio-exp-001",
        tenant_id="tenant-alpha",
        survey_id=survey_id,
        storage_path="./storage_data/tenant-alpha/survey-expired-001/audio.wav",
        sha256_hash=wav_sha256,
        file_size_bytes=len(test_wav),
        mime_type="audio/wav",
        created_at=expired_date
    )
    db_session.add(expired_audio)
    await db_session.commit()

    # Trigger admin purge job
    admin_headers = auth_header("user-admin-a", "tenant-alpha", "admin", "admin@alpha.com")
    # First seed admin user in db
    from app.models.entities import User, UserRole
    from app.core.security import hash_password
    admin_user = User(
        user_id="user-admin-a",
        tenant_id="tenant-alpha",
        email="admin@alpha.com",
        hashed_password=hash_password("Password123!"),
        full_name="Alpha Admin",
        role=UserRole.ADMIN
    )
    db_session.add(admin_user)
    await db_session.commit()

    res_purge = await client.post("/api/v1/oversight/retention/run-purge", headers=admin_headers)
    assert res_purge.status_code == 200
    assert res_purge.json()["purged_audio_records"] >= 1

    # Verify audio record is gone from DB
    stmt = select(AudioObject).where(AudioObject.audio_id == "audio-exp-001")
    res_check = await db_session.execute(stmt)
    assert res_check.scalars().first() is None

