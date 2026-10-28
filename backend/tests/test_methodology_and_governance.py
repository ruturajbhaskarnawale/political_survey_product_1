import pytest
import hashlib
from datetime import datetime, timedelta, timezone

from .conftest import auth_header
from .test_tenant_isolation import create_test_wav_bytes

@pytest.mark.asyncio
async def test_accuracy_dashboard_metrics(client, db_session):
    """
    F13 Acceptance Criteria:
    Reports WER benchmarks across Indic languages, topic classification precision/recall,
    and measured latency percentiles.
    """
    supervisor_headers = auth_header("user-supervisor-a", "tenant-alpha", "supervisor", "supervisor@alpha.com")

    res = await client.get("/api/v1/methodology/accuracy-metrics", headers=supervisor_headers)
    assert res.status_code == 200
    data = res.json()

    assert "transcription" in data
    assert "classification" in data
    assert "latency_percentiles_ms" in data

    assert "marathi" in data["transcription"]["benchmark_wer"]
    assert "hindi" in data["transcription"]["benchmark_wer"]
    assert data["classification"]["overall_recall"] >= 0.90
    assert data["latency_percentiles_ms"]["p50"] > 0

@pytest.mark.asyncio
async def test_campaign_glossary_management(client, db_session):
    """
    F14 Acceptance Criteria:
    Campaigns can store and retrieve vernacular glossary terms and scheme names.
    """
    supervisor_headers = auth_header("user-supervisor-a", "tenant-alpha", "supervisor", "supervisor@alpha.com")

    terms = {
        "Ladki Bahin": "Direct financial transfer scheme for women in Maharashtra",
        "MIDC": "Maharashtra Industrial Development Corporation industrial zone",
        "Ration Card": "Public Distribution System food entitlement"
    }

    # Update glossary
    res_post = await client.post(
        "/api/v1/methodology/campaigns/camp-alpha-1/glossary",
        json={"terms": terms},
        headers=supervisor_headers
    )
    assert res_post.status_code == 200
    assert res_post.json()["glossary_terms_count"] == 3

    # Retrieve glossary
    res_get = await client.get("/api/v1/methodology/campaigns/camp-alpha-1/glossary", headers=supervisor_headers)
    assert res_get.status_code == 200
    assert "Ladki Bahin" in res_get.json()["glossary"]

@pytest.mark.asyncio
async def test_editable_taxonomy_versioning(client, db_session):
    """
    F15 Acceptance Criteria:
    Campaigns can update and version their civic issue categories.
    """
    supervisor_headers = auth_header("user-supervisor-a", "tenant-alpha", "supervisor", "supervisor@alpha.com")

    new_categories = [
        "Water Scarcity & Pipeline Issues",
        "Road Quality & Potholes",
        "Electricity & Load Shedding",
        "Healthcare Primary Clinics",
        "Agricultural MSP Support"
    ]

    res = await client.post(
        "/api/v1/methodology/campaigns/camp-alpha-1/taxonomy",
        json={"taxonomy_version": "v2.1", "categories": new_categories},
        headers=supervisor_headers
    )
    assert res.status_code == 200
    data = res.json()
    assert data["taxonomy_version"] == "v2.1"
    assert len(data["categories"]) == 5

    # Verify retrieval
    res_get = await client.get("/api/v1/methodology/campaigns/camp-alpha-1/taxonomy", headers=supervisor_headers)
    assert res_get.status_code == 200
    assert res_get.json()["taxonomy_version"] == "v2.1"

@pytest.mark.asyncio
async def test_sampling_quotas_and_post_stratification_weighting(client, db_session):
    """
    F16 Acceptance Criteria:
    Computes post-stratification weights, margin of error (95% CI),
    and identifies under-sampled booths.
    """
    supervisor_headers = auth_header("user-supervisor-a", "tenant-alpha", "supervisor", "supervisor@alpha.com")
    surveyor_headers = auth_header("user-surveyor-a", "tenant-alpha", "surveyor", "surveyor@alpha.com")

    # Set quotas for campaign
    quotas = {
        "booth_north_1": 100,
        "booth_south_2": 150
    }
    await client.post(
        "/api/v1/methodology/campaigns/camp-alpha-1/quotas",
        json={"quotas": quotas},
        headers=supervisor_headers
    )

    # Seed 1 survey into booth_north_1
    test_wav = create_test_wav_bytes()
    wav_sha256 = hashlib.sha256(test_wav).hexdigest()
    survey_id = "survey-weighting-01"
    payload = {
        "survey_id": survey_id,
        "campaign_id": "camp-alpha-1",
        "consent": {"consent_id": "c-w-1", "notice_version": "v2025.1", "language": "en", "method": "tap"},
        "evidence": {
            "audio_sha256": wav_sha256,
            "gps_samples": [{"lat": 18.52, "lng": 73.85, "accuracy_m": 5.0, "is_mock": False, "timestamp": datetime.now(timezone.utc).isoformat()}]
        }
    }
    await client.post("/api/v1/surveys", json=payload, headers=surveyor_headers)

    # Query sampling analysis
    res_analysis = await client.get("/api/v1/methodology/campaigns/camp-alpha-1/sampling-analysis", headers=supervisor_headers)
    assert res_analysis.status_code == 200
    data = res_analysis.json()

    assert data["target_total"] == 250
    assert "booth_stats" in data
    assert "booth_north_1" in data["booth_stats"]
    assert "booth_south_2" in data["booth_stats"]
    assert data["margin_of_error_percent"] > 0
    assert any("UNDER_SAMPLED_BOOTH" in w for w in data["warnings"])

@pytest.mark.asyncio
async def test_publication_blackout_guardrail_blocks_export(client, db_session):
    """
    F17 Acceptance Criteria:
    During an active election silent period, exports are blocked with 403 Forbidden.
    """
    admin_headers = auth_header("user-admin-a", "tenant-alpha", "admin", "admin@alpha.com")
    supervisor_headers = auth_header("user-supervisor-a", "tenant-alpha", "supervisor", "supervisor@alpha.com")

    # Set active blackout window (from 1 hour ago to 47 hours ahead)
    now = datetime.now(timezone.utc)
    blackout_payload = {
        "blackout_start": (now - timedelta(hours=1)).isoformat(),
        "blackout_end": (now + timedelta(hours=47)).isoformat()
    }
    res_blackout = await client.post(
        "/api/v1/methodology/campaigns/camp-alpha-1/blackout",
        json=blackout_payload,
        headers=admin_headers
    )
    assert res_blackout.status_code == 200

    # Attempt export -> Must fail closed with 403 Forbidden
    res_export = await client.get(
        "/api/v1/methodology/campaigns/camp-alpha-1/export?format=csv",
        headers=supervisor_headers
    )
    assert res_export.status_code == 403
    assert "silent period" in res_export.json()["detail"].lower()

    # Clear blackout window
    await client.post(
        "/api/v1/methodology/campaigns/camp-alpha-1/blackout",
        json={"blackout_start": None, "blackout_end": None},
        headers=admin_headers
    )

@pytest.mark.asyncio
async def test_multi_format_exports_with_sha256_manifest(client, db_session):
    """
    F18 Acceptance Criteria:
    Generates verifiable CSV, JSON, and ODK exports with X-Export-SHA256 headers.
    """
    supervisor_headers = auth_header("user-supervisor-a", "tenant-alpha", "supervisor", "supervisor@alpha.com")

    # CSV Export
    res_csv = await client.get("/api/v1/methodology/campaigns/camp-alpha-1/export?format=csv", headers=supervisor_headers)
    assert res_csv.status_code == 200
    assert "survey_id,created_at" in res_csv.text
    csv_sha = res_csv.headers.get("X-Export-SHA256")
    assert csv_sha is not None
    assert hashlib.sha256(res_csv.text.encode("utf-8")).hexdigest() == csv_sha

    # JSON Export
    res_json = await client.get("/api/v1/methodology/campaigns/camp-alpha-1/export?format=json", headers=supervisor_headers)
    assert res_json.status_code == 200
    json_data = res_json.json()
    assert "surveys" in json_data

    # ODK / KoboToolbox Export
    res_odk = await client.get("/api/v1/methodology/campaigns/camp-alpha-1/export?format=odk", headers=supervisor_headers)
    assert res_odk.status_code == 200
    odk_data = res_odk.json()
    assert "odk_submissions" in odk_data

