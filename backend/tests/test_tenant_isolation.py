import pytest
import hashlib
from datetime import datetime, timezone
from .conftest import auth_header

# Standard valid PCM WAV header (44 bytes) for test audio synthesis
def create_test_wav_bytes(duration_samples=16000) -> bytes:
    # 16kHz, 16-bit, mono PCM WAV
    sample_rate = 16000
    byte_rate = sample_rate * 2
    data_size = duration_samples * 2
    file_size = 36 + data_size
    
    header = bytearray()
    header.extend(b"RIFF")
    header.extend(file_size.to_bytes(4, "little"))
    header.extend(b"WAVE")
    header.extend(b"fmt ")
    header.extend((16).to_bytes(4, "little")) # Subchunk1Size
    header.extend((1).to_bytes(2, "little"))  # AudioFormat (PCM)
    header.extend((1).to_bytes(2, "little"))  # NumChannels (Mono)
    header.extend(sample_rate.to_bytes(4, "little"))
    header.extend(byte_rate.to_bytes(4, "little"))
    header.extend((2).to_bytes(2, "little"))  # BlockAlign
    header.extend((16).to_bytes(2, "little")) # BitsPerSample
    header.extend(b"data")
    header.extend(data_size.to_bytes(4, "little"))
    
    # 1 second of silence
    data = b"\x00" * data_size
    return bytes(header + data)

@pytest.mark.asyncio
async def test_cross_tenant_survey_isolation(client):
    """
    CRITICAL TEST: Cross-tenant attack demonstration.
    Tenant A creates a survey and uploads audio.
    Tenant B attempts to access, upload audio to, or withdraw Tenant A's survey.
    All cross-tenant attempts MUST FAIL CLOSED (404 Not Found).
    """
    headers_a = auth_header("user-surveyor-a", "tenant-alpha", "surveyor", "surveyor@alpha.com")
    headers_b = auth_header("user-surveyor-b", "tenant-beta", "surveyor", "surveyor@beta.com")

    test_wav = create_test_wav_bytes()
    wav_sha256 = hashlib.sha256(test_wav).hexdigest()

    survey_id = "survey-iso-test-001"
    payload = {
        "survey_id": survey_id,
        "campaign_id": "camp-alpha-1",
        "consent": {
            "consent_id": "consent-001",
            "notice_version": "v2025.1",
            "language": "hi",
            "method": "tap",
            "granted_at": datetime.now(timezone.utc).isoformat()
        },
        "evidence": {
            "audio_sha256": wav_sha256,
            "gps_samples": [
                {
                    "lat": 18.5204,
                    "lng": 73.8567,
                    "accuracy_m": 8.5,
                    "is_mock": False,
                    "timestamp": datetime.now(timezone.utc).isoformat()
                }
            ]
        }
    }

    # 1. Tenant A creates the survey
    res_create = await client.post("/api/v1/surveys", json=payload, headers=headers_a)
    assert res_create.status_code == 201
    assert res_create.json()["tenant_id"] == "tenant-alpha"

    # 2. Tenant A uploads audio with matching SHA-256
    res_upload_a = await client.put(
        f"/api/v1/surveys/{survey_id}/audio",
        files={"file": ("interview.wav", test_wav, "audio/wav")},
        headers={**headers_a, "X-Content-SHA256": wav_sha256}
    )
    assert res_upload_a.status_code == 200
    assert res_upload_a.json()["status"] == "UPLOADED_VERIFIED"

    # 3. ATTACK: Tenant B attempts to upload audio to Tenant A's survey -> MUST FAIL (404)
    res_attack_upload = await client.put(
        f"/api/v1/surveys/{survey_id}/audio",
        files={"file": ("malicious.wav", test_wav, "audio/wav")},
        headers={**headers_b, "X-Content-SHA256": wav_sha256}
    )
    assert res_attack_upload.status_code == 404, "Security violation: Cross-tenant audio upload did not fail closed!"

    # 4. ATTACK: Tenant B attempts to request signed clip playback for Tenant A's survey -> MUST FAIL (404)
    res_attack_clip = await client.get(
        f"/api/v1/surveys/{survey_id}/clips/seg-001",
        headers=headers_b
    )
    assert res_attack_clip.status_code == 404, "Security violation: Cross-tenant clip playback access did not fail closed!"

    # 5. ATTACK: Tenant B attempts to withdraw consent on Tenant A's survey -> MUST FAIL (404)
    res_attack_withdraw = await client.post(
        f"/api/v1/surveys/{survey_id}/withdraw",
        json={"reason": "Adversary withdrawal"},
        headers=headers_b
    )
    assert res_attack_withdraw.status_code == 404, "Security violation: Cross-tenant consent withdrawal did not fail closed!"

@pytest.mark.asyncio
async def test_campaign_list_tenant_isolation(client):
    """Verify that GET /campaigns strictly lists records for caller's tenant only."""
    headers_a = auth_header("user-surveyor-a", "tenant-alpha", "surveyor", "surveyor@alpha.com")
    headers_b = auth_header("user-surveyor-b", "tenant-beta", "surveyor", "surveyor@beta.com")

    res_a = await client.get("/api/v1/campaigns", headers=headers_a)
    assert res_a.status_code == 200
    campaigns_a = res_a.json()
    assert len(campaigns_a) == 1
    assert campaigns_a[0]["campaign_id"] == "camp-alpha-1"
    assert campaigns_a[0]["tenant_id"] == "tenant-alpha"

    res_b = await client.get("/api/v1/campaigns", headers=headers_b)
    assert res_b.status_code == 200
    campaigns_b = res_b.json()
    assert len(campaigns_b) == 1
    assert campaigns_b[0]["campaign_id"] == "camp-beta-1"
    assert campaigns_b[0]["tenant_id"] == "tenant-beta"
