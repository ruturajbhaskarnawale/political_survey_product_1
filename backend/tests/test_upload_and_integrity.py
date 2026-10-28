import pytest
import hashlib
from datetime import datetime, timezone
from .conftest import auth_header
from .test_tenant_isolation import create_test_wav_bytes

@pytest.mark.asyncio
async def test_survey_creation_idempotency(client):
    """F5: Re-submitting the same client-generated survey_id returns the existing survey without duplication."""
    headers = auth_header("user-surveyor-a", "tenant-alpha", "surveyor", "surveyor@alpha.com")
    
    test_wav = create_test_wav_bytes()
    wav_sha256 = hashlib.sha256(test_wav).hexdigest()
    survey_id = "survey-idempotent-001"

    payload = {
        "survey_id": survey_id,
        "campaign_id": "camp-alpha-1",
        "consent": {
            "consent_id": "consent-idem-001",
            "notice_version": "v2025.1",
            "language": "mr",
            "method": "tap"
        },
        "evidence": {
            "audio_sha256": wav_sha256,
            "gps_samples": [
                {
                    "lat": 18.5204,
                    "lng": 73.8567,
                    "accuracy_m": 5.0,
                    "is_mock": False,
                    "timestamp": datetime.now(timezone.utc).isoformat()
                }
            ]
        }
    }

    # First submission
    res1 = await client.post("/api/v1/surveys", json=payload, headers=headers)
    assert res1.status_code == 201
    data1 = res1.json()

    # Retry submission (network drop or retry scenario)
    res2 = await client.post("/api/v1/surveys", json=payload, headers=headers)
    assert res2.status_code == 201 or res2.status_code == 200
    data2 = res2.json()

    assert data1["survey_id"] == data2["survey_id"]
    assert data1["tenant_id"] == data2["tenant_id"]

@pytest.mark.asyncio
async def test_audio_sha256_hash_mismatch_rejected(client):
    """F6: Upload fails if the computed SHA-256 does not match the evidence bundle hash or header."""
    headers = auth_header("user-surveyor-a", "tenant-alpha", "surveyor", "surveyor@alpha.com")
    
    test_wav = create_test_wav_bytes()
    wav_sha256 = hashlib.sha256(test_wav).hexdigest()
    survey_id = "survey-hash-test-001"

    # Register survey with the genuine hash
    payload = {
        "survey_id": survey_id,
        "campaign_id": "camp-alpha-1",
        "consent": {
            "consent_id": "consent-h-001",
            "notice_version": "v2025.1",
            "language": "hi",
            "method": "verbal_yes"
        },
        "evidence": {
            "audio_sha256": wav_sha256,
            "gps_samples": [
                {"lat": 18.5, "lng": 73.8, "accuracy_m": 6.0, "is_mock": False, "timestamp": datetime.now(timezone.utc).isoformat()}
            ]
        }
    }
    await client.post("/api/v1/surveys", json=payload, headers=headers)

    # Attempt to upload altered audio (different byte at end)
    corrupted_wav = test_wav[:-1] + b"\x01"
    
    res_tamper = await client.put(
        f"/api/v1/surveys/{survey_id}/audio",
        files={"file": ("interview.wav", corrupted_wav, "audio/wav")},
        headers={**headers, "X-Content-SHA256": wav_sha256}
    )
    assert res_tamper.status_code == 400
    assert "Integrity check failed" in res_tamper.json()["detail"]

@pytest.mark.asyncio
async def test_audio_invalid_magic_bytes_rejected(client):
    """SEC-07: Upload fails if file has a .wav extension but contains non-audio bytes."""
    headers = auth_header("user-surveyor-a", "tenant-alpha", "surveyor", "surveyor@alpha.com")
    survey_id = "survey-magic-test-001"

    fake_wav_bytes = b"NOT_AN_AUDIO_FILE_JUST_PLAIN_TEXT"
    fake_sha256 = hashlib.sha256(fake_wav_bytes).hexdigest()

    payload = {
        "survey_id": survey_id,
        "campaign_id": "camp-alpha-1",
        "consent": {
            "consent_id": "c-magic-001",
            "notice_version": "v2025.1",
            "language": "en",
            "method": "tap"
        },
        "evidence": {
            "audio_sha256": fake_sha256,
            "gps_samples": [
                {"lat": 18.5, "lng": 73.8, "accuracy_m": 4.0, "is_mock": False, "timestamp": datetime.now(timezone.utc).isoformat()}
            ]
        }
    }
    await client.post("/api/v1/surveys", json=payload, headers=headers)

    res_bad_format = await client.put(
        f"/api/v1/surveys/{survey_id}/audio",
        files={"file": ("attack.wav", fake_wav_bytes, "audio/wav")},
        headers={**headers, "X-Content-SHA256": fake_sha256}
    )
    assert res_bad_format.status_code == 400
    assert "Invalid audio format" in res_bad_format.json()["detail"]

@pytest.mark.asyncio
async def test_consent_withdrawal_purges_audio(client):
    """F2 & DPDP Act 2023: Withdrawal marks survey WITHDRAWN and purges audio."""
    headers = auth_header("user-surveyor-a", "tenant-alpha", "surveyor", "surveyor@alpha.com")
    test_wav = create_test_wav_bytes()
    wav_sha256 = hashlib.sha256(test_wav).hexdigest()
    survey_id = "survey-withdraw-test-001"

    payload = {
        "survey_id": survey_id,
        "campaign_id": "camp-alpha-1",
        "consent": {
            "consent_id": "c-w-001",
            "notice_version": "v2025.1",
            "language": "hi",
            "method": "tap"
        },
        "evidence": {
            "audio_sha256": wav_sha256,
            "gps_samples": [{"lat": 18.5, "lng": 73.8, "accuracy_m": 5.0, "is_mock": False, "timestamp": datetime.now(timezone.utc).isoformat()}]
        }
    }
    await client.post("/api/v1/surveys", json=payload, headers=headers)
    await client.put(
        f"/api/v1/surveys/{survey_id}/audio",
        files={"file": ("interview.wav", test_wav, "audio/wav")},
        headers={**headers, "X-Content-SHA256": wav_sha256}
    )

    # Exercise withdrawal
    res_withdraw = await client.post(
        f"/api/v1/surveys/{survey_id}/withdraw",
        json={"reason": "Respondent requested deletion under DPDP Act"},
        headers=headers
    )
    assert res_withdraw.status_code == 200
    assert res_withdraw.json()["status"] == "SUCCESS"

    # Audio playback must now return 404 (purged)
    res_clip = await client.get(f"/api/v1/surveys/{survey_id}/clips/seg-001", headers=headers)
    assert res_clip.status_code == 404
