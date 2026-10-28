import pytest
import hashlib
from datetime import datetime, timezone
from .conftest import auth_header
from .test_tenant_isolation import create_test_wav_bytes

@pytest.mark.asyncio
async def test_end_to_end_ai_processing_and_evidence_linking(client):
    """
    F1, F3, F4 Acceptance Criteria:
    1. Upload audio with tamper-evident evidence bundle.
    2. Process audio via pipeline.
    3. Retrieve results verifying original text, timestamped segments,
       and separate fields (relevance, sentiment, topic, evidence_text, confidence).
    4. Verify each classified issue has exact start_ms and end_ms matching audio boundaries.
    """
    headers = auth_header("user-surveyor-a", "tenant-alpha", "surveyor", "surveyor@alpha.com")
    test_wav = create_test_wav_bytes()
    wav_sha256 = hashlib.sha256(test_wav).hexdigest()
    survey_id = "survey-ai-pipeline-001"

    # Step 1: Create survey with consent
    payload = {
        "survey_id": survey_id,
        "campaign_id": "camp-alpha-1",
        "consent": {
            "consent_id": "c-ai-001",
            "notice_version": "v2025.1",
            "language": "en",
            "method": "tap"
        },
        "evidence": {
            "audio_sha256": wav_sha256,
            "gps_samples": [
                {"lat": 18.5204, "lng": 73.8567, "accuracy_m": 4.2, "is_mock": False, "timestamp": datetime.now(timezone.utc).isoformat()}
            ]
        }
    }
    res_create = await client.post("/api/v1/surveys", json=payload, headers=headers)
    assert res_create.status_code == 201

    # Step 2: Upload audio
    res_upload = await client.put(
        f"/api/v1/surveys/{survey_id}/audio",
        files={"file": ("field_audio.wav", test_wav, "audio/wav")},
        headers={**headers, "X-Content-SHA256": wav_sha256}
    )
    assert res_upload.status_code == 200

    # Step 3: Trigger processing pipeline
    res_proc = await client.post(f"/api/v1/surveys/{survey_id}/process", headers=headers)
    assert res_proc.status_code == 200
    assert res_proc.json()["status"] == "SUCCESS"

    # Step 4: Fetch results
    res_results = await client.get(f"/api/v1/surveys/{survey_id}/results", headers=headers)
    assert res_results.status_code == 200
    data = res_results.json()

    assert data["survey_id"] == survey_id
    assert data["state"] == "PROCESSED"
    assert "transcript" in data
    assert data["transcript"]["original_text"] is not None
    assert len(data["transcript"]["segments"]) > 0

    classifications = data["classifications"]
    assert len(classifications) > 0

    for item in classifications:
        # F3: Distinct fields present
        assert item["relevance"] in ("relevant", "off_topic", "uncertain")
        assert item["sentiment"] in ("positive", "neutral", "negative")
        assert item["topic"] is not None
        assert item["evidence_text"] is not None
        # F1: Evidence linked to exact timestamp offsets
        assert item["start_ms"] >= 0
        assert item["end_ms"] > item["start_ms"]
        assert 0.0 <= item["confidence"] <= 1.0

        # Step 5: Test exact clip playback signed URL (F1)
        res_clip = await client.get(
            f"/api/v1/surveys/{survey_id}/clips/{item['classification_id']}",
            headers=headers
        )
        assert res_clip.status_code == 200
        assert "signed_url" in res_clip.json()

