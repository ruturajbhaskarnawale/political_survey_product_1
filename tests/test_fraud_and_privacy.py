import pytest
import hashlib
from datetime import datetime, timedelta, timezone
from sqlalchemy import select

from .conftest import auth_header
from .test_tenant_isolation import create_test_wav_bytes
from app.services.privacy.redaction import RedactionEngine
from app.services.ai.diarization import RuleAndAcousticDiarizer

@pytest.mark.asyncio
async def test_fraud_mock_gps_detected_triggers_high_risk(client, db_session):
    """
    F8 Acceptance Criteria:
    GPS telemetry with mock provider flag (is_mock=True) triggers MOCK_GPS_DETECTED
    and marks composite risk level as 'high'.
    """
    surveyor_headers = auth_header("user-surveyor-a", "tenant-alpha", "surveyor", "surveyor@alpha.com")
    supervisor_headers = auth_header("user-supervisor-a", "tenant-alpha", "supervisor", "supervisor@alpha.com")

    test_wav = create_test_wav_bytes()
    wav_sha256 = hashlib.sha256(test_wav).hexdigest()
    survey_id = "survey-fraud-mock-01"

    payload = {
        "survey_id": survey_id,
        "campaign_id": "camp-alpha-1",
        "consent": {"consent_id": "c-fraud-1", "notice_version": "v2025.1", "language": "en", "method": "tap"},
        "evidence": {
            "audio_sha256": wav_sha256,
            "gps_samples": [
                {
                    "lat": 18.5204,
                    "lng": 73.8567,
                    "accuracy_m": 8.0,
                    "is_mock": True, # Mock Location injection
                    "timestamp": datetime.now(timezone.utc).isoformat()
                }
            ]
        }
    }

    # Upload survey & audio
    res_create = await client.post("/api/v1/surveys", json=payload, headers=surveyor_headers)
    assert res_create.status_code == 201

    await client.put(
        f"/api/v1/surveys/{survey_id}/audio",
        files={"file": ("interview.wav", test_wav, "audio/wav")},
        headers={**surveyor_headers, "X-Content-SHA256": wav_sha256}
    )

    # Supervisor triggers fraud evaluation
    res_eval = await client.post(
        f"/api/v1/integrity/surveys/{survey_id}/fraud-evaluate",
        headers=supervisor_headers
    )
    assert res_eval.status_code == 200
    data = res_eval.json()
    assert data["level"] == "high"
    assert "MOCK_GPS_DETECTED" in data["reasons"]

    # Verify surveyor is forbidden from viewing confidential fraud scores
    res_surveyor_peek = await client.get(
        f"/api/v1/integrity/surveys/{survey_id}/fraud-score",
        headers=surveyor_headers
    )
    assert res_surveyor_peek.status_code == 403

    # Supervisor can view
    res_sup_score = await client.get(
        f"/api/v1/integrity/surveys/{survey_id}/fraud-score",
        headers=supervisor_headers
    )
    assert res_sup_score.status_code == 200
    assert res_sup_score.json()["level"] == "high"

@pytest.mark.asyncio
async def test_fraud_duplicate_audio_hash_collision(client, db_session):
    """
    F9 Acceptance Criteria:
    Reusing identical audio across multiple surveys triggers DUPLICATE_AUDIO_HASH collision
    and flags high fraud risk.
    """
    surveyor_headers = auth_header("user-surveyor-a", "tenant-alpha", "surveyor", "surveyor@alpha.com")
    supervisor_headers = auth_header("user-supervisor-a", "tenant-alpha", "supervisor", "supervisor@alpha.com")

    test_wav = create_test_wav_bytes()
    wav_sha256 = hashlib.sha256(test_wav).hexdigest()
    
    # Survey A
    survey_a_id = "survey-orig-audio-01"
    payload_a = {
        "survey_id": survey_a_id,
        "campaign_id": "camp-alpha-1",
        "consent": {"consent_id": "c-orig-1", "notice_version": "v2025.1", "language": "en", "method": "tap"},
        "evidence": {
            "audio_sha256": wav_sha256,
            "gps_samples": [{"lat": 18.52, "lng": 73.85, "accuracy_m": 5.0, "is_mock": False, "timestamp": datetime.now(timezone.utc).isoformat()}]
        }
    }
    await client.post("/api/v1/surveys", json=payload_a, headers=surveyor_headers)
    await client.put(f"/api/v1/surveys/{survey_a_id}/audio", files={"file": ("interview.wav", test_wav, "audio/wav")}, headers={**surveyor_headers, "X-Content-SHA256": wav_sha256})

    # Survey B reusing the exact same audio
    survey_b_id = "survey-dup-audio-02"
    payload_b = {
        "survey_id": survey_b_id,
        "campaign_id": "camp-alpha-1",
        "consent": {"consent_id": "c-dup-2", "notice_version": "v2025.1", "language": "en", "method": "tap"},
        "evidence": {
            "audio_sha256": wav_sha256,
            "gps_samples": [{"lat": 18.53, "lng": 73.86, "accuracy_m": 5.0, "is_mock": False, "timestamp": datetime.now(timezone.utc).isoformat()}]
        }
    }
    await client.post("/api/v1/surveys", json=payload_b, headers=surveyor_headers)
    await client.put(f"/api/v1/surveys/{survey_b_id}/audio", files={"file": ("interview.wav", test_wav, "audio/wav")}, headers={**surveyor_headers, "X-Content-SHA256": wav_sha256})

    # Evaluate Survey B
    res_eval = await client.post(f"/api/v1/integrity/surveys/{survey_b_id}/fraud-evaluate", headers=supervisor_headers)
    assert res_eval.status_code == 200
    data = res_eval.json()
    assert data["level"] == "high"
    assert "DUPLICATE_AUDIO_HASH" in data["reasons"]

@pytest.mark.asyncio
async def test_verification_callbacks_sampling_and_outcome(client, db_session):
    """
    F10 Acceptance Criteria:
    Stratified sampling generates audit callbacks, and supervisors can log outcomes.
    """
    surveyor_headers = auth_header("user-surveyor-a", "tenant-alpha", "surveyor", "surveyor@alpha.com")
    supervisor_headers = auth_header("user-supervisor-a", "tenant-alpha", "supervisor", "supervisor@alpha.com")

    # Seed a survey to sample
    test_wav = create_test_wav_bytes()
    wav_sha256 = hashlib.sha256(test_wav).hexdigest()
    survey_id = "survey-cb-sample-01"
    payload = {
        "survey_id": survey_id,
        "campaign_id": "camp-alpha-1",
        "consent": {"consent_id": "c-cb-1", "notice_version": "v2025.1", "language": "en", "method": "tap"},
        "evidence": {
            "audio_sha256": wav_sha256,
            "gps_samples": [{"lat": 18.52, "lng": 73.85, "accuracy_m": 6.0, "is_mock": False, "timestamp": datetime.now(timezone.utc).isoformat()}]
        }
    }
    await client.post("/api/v1/surveys", json=payload, headers=surveyor_headers)

    # Sample callbacks for campaign
    res_sample = await client.post(
        "/api/v1/integrity/callbacks/sample",
        json={"campaign_id": "camp-alpha-1", "sample_percentage": 1.0},
        headers=supervisor_headers
    )
    assert res_sample.status_code == 200
    sample_data = res_sample.json()
    assert "sampled_count" in sample_data
    assert sample_data["sampled_count"] >= 1

    # List callbacks
    res_list = await client.get("/api/v1/integrity/callbacks", headers=supervisor_headers)
    assert res_list.status_code == 200
    callbacks = res_list.json()
    assert len(callbacks) > 0

    first_cb = callbacks[0]
    cb_id = first_cb["callback_id"]

    # Log supervisor outcome
    res_outcome = await client.post(
        f"/api/v1/integrity/callbacks/{cb_id}/outcome",
        json={"status": "confirmed", "notes": "Citizen verified household interview occurred as recorded."},
        headers=supervisor_headers
    )
    assert res_outcome.status_code == 200
    assert res_outcome.json()["status"] == "confirmed"

@pytest.mark.asyncio
async def test_pii_redaction_pipeline_masks_identifiers(client, db_session):
    """
    F12 Acceptance Criteria:
    Detects and masks Indian mobile phones, Aadhaar, Voter IDs, and names following honorifics.
    """
    raw_speech = (
        "Hello, my name is Shri Ramesh Patil and my phone number is +91 9876543210. "
        "My Voter ID card is ABC1234567 and my Aadhaar number is 2345 6789 0123. "
        "The drainage on main road is broken."
    )

    redacted_text, log = RedactionEngine.redact_text(raw_speech)

    # Verify sensitive data replaced with tokens
    assert "+91 9876543210" not in redacted_text
    assert "[REDACTED_PHONE]" in redacted_text
    assert "ABC1234567" not in redacted_text
    assert "[REDACTED_VOTER_ID]" in redacted_text
    assert "2345 6789 0123" not in redacted_text
    assert "[REDACTED_AADHAAR]" in redacted_text
    assert "Ramesh Patil" not in redacted_text
    assert "[REDACTED_NAME]" in redacted_text

    # Verify civic complaint content preserved
    assert "drainage on main road is broken" in redacted_text

@pytest.mark.asyncio
async def test_speaker_diarization_identifies_interviewer_and_citizen():
    """
    F11 Acceptance Criteria:
    Diarizer classifies conversational turns between surveyor inquiries and respondent statements.
    """
    diarizer = RuleAndAcousticDiarizer()
    segments = [
        {"start_ms": 0, "end_ms": 2500, "text": "तुमच्या भागात पाण्याची काय समस्या आहे?"},
        {"start_ms": 2600, "end_ms": 6500, "text": "पाणी दोन दिवसातून एकदाच येते आणि रस्त्यावर खड्डे आहेत."},
        {"start_ms": 6600, "end_ms": 8500, "text": "वीज पुरवठा सुरळीत आहे का?"},
        {"start_ms": 8600, "end_ms": 11000, "text": "नाही, रोज संध्याकाळी लोडशेडिंग होते."}
    ]

    diarized = await diarizer.diarize(segments)
    assert len(diarized) == 4
    assert diarized[0].speaker == "surveyor"
    assert diarized[1].speaker == "respondent"
    assert diarized[2].speaker == "surveyor"
    assert diarized[3].speaker == "respondent"

@pytest.mark.asyncio
async def test_end_to_end_transcript_pii_redaction_endpoint(client, db_session):
    """
    F12 Acceptance Criteria:
    Invoking /redact-pii persists redacted text and segments to the database.
    """
    surveyor_headers = auth_header("user-surveyor-a", "tenant-alpha", "surveyor", "surveyor@alpha.com")
    supervisor_headers = auth_header("user-supervisor-a", "tenant-alpha", "supervisor", "supervisor@alpha.com")

    test_wav = create_test_wav_bytes()
    wav_sha256 = hashlib.sha256(test_wav).hexdigest()
    survey_id = "survey-pii-redact-01"

    payload = {
        "survey_id": survey_id,
        "campaign_id": "camp-alpha-1",
        "consent": {"consent_id": "c-pii-1", "notice_version": "v2025.1", "language": "en", "method": "tap"},
        "evidence": {
            "audio_sha256": wav_sha256,
            "gps_samples": [{"lat": 18.52, "lng": 73.85, "accuracy_m": 4.0, "is_mock": False, "timestamp": datetime.now(timezone.utc).isoformat()}]
        }
    }
    await client.post("/api/v1/surveys", json=payload, headers=surveyor_headers)
    await client.put(f"/api/v1/surveys/{survey_id}/audio", files={"file": ("interview.wav", test_wav, "audio/wav")}, headers={**surveyor_headers, "X-Content-SHA256": wav_sha256})
    await client.post(f"/api/v1/surveys/{survey_id}/process", headers=surveyor_headers)

    # Redact transcript
    res_redact = await client.post(f"/api/v1/integrity/surveys/{survey_id}/redact-pii", headers=supervisor_headers)
    assert res_redact.status_code == 200
    redact_data = res_redact.json()
    assert "redacted_text" in redact_data
    assert redact_data["redacted_length"] > 0

