import os
import sys
import json
import hashlib
from datetime import datetime, timezone

sys.path.insert(0, os.path.abspath("backend"))

from app.core.security import hash_password, verify_password, create_access_token, create_refresh_token, decode_token
from app.services.privacy.redaction import (
    RedactionEngine, PHONE_PATTERN, AADHAAR_PATTERN, VOTER_ID_PATTERN, EMAIL_PATTERN, NAME_HONORIFIC_PATTERN
)
from app.services.ai.diarization import RuleAndAcousticDiarizer

os.makedirs("migration/golden_vectors", exist_ok=True)
os.makedirs("migration/fixtures", exist_ok=True)

import asyncio

async def main():
    # 1. Auth Golden Vector
    sample_password = "SecurePassword123!"
    hashed_pw = hash_password(sample_password)
    is_valid = verify_password(sample_password, hashed_pw)
    is_invalid = verify_password("WrongPassword!", hashed_pw)

    sample_claims = {
        "sub": "usr-test-123",
        "tenant_id": "tenant-alpha",
        "role": "supervisor",
        "email": "supervisor@test.com"
    }
    access_tok = create_access_token(sample_claims)
    refresh_tok = create_refresh_token(sample_claims)
    decoded_access = decode_token(access_tok)

    auth_vector = {
        "password_input": sample_password,
        "argon2_hash": hashed_pw,
        "verification_valid": is_valid,
        "verification_invalid": is_invalid,
        "claims_input": sample_claims,
        "jwt_algorithm": "HS256",
        "decoded_token_sub": decoded_access["sub"],
        "decoded_token_tenant": decoded_access["tenant_id"],
        "decoded_token_role": decoded_access["role"]
    }
    with open("migration/golden_vectors/auth_golden_vector.json", "w", encoding="utf-8") as f:
        json.dump(auth_vector, f, indent=2)

    # 2. PII Redaction Golden Vector (Multilingual)
    pii_test_cases = [
        {
            "name": "english_aadhaar_phone_email_voter",
            "input": "My Aadhaar is 2345 6789 0123 and phone is +91 98765 43210. Contact me at john.doe@example.com with voter ID ABC1234567. My name is Mr. John Doe.",
            "expected_redacted": RedactionEngine.redact_text("My Aadhaar is 2345 6789 0123 and phone is +91 98765 43210. Contact me at john.doe@example.com with voter ID ABC1234567. My name is Mr. John Doe.")[0],
            "log": RedactionEngine.redact_text("My Aadhaar is 2345 6789 0123 and phone is +91 98765 43210. Contact me at john.doe@example.com with voter ID ABC1234567. My name is Mr. John Doe.")[1]
        },
        {
            "name": "hindi_aadhaar_phone_name",
            "input": "मेरा आधार 9876-5432-1098 आहे आणि फोन नंबर 91234 56789 आहे. मी श्री रमेश पाटील बोलतोय.",
            "expected_redacted": RedactionEngine.redact_text("मेरा आधार 9876-5432-1098 आहे आणि फोन नंबर 91234 56789 आहे. मी श्री रमेश पाटील बोलतोय.")[0],
            "log": RedactionEngine.redact_text("मेरा आधार 9876-5432-1098 आहे आणि फोन नंबर 91234 56789 आहे. मी श्री रमेश पाटील बोलतोय.")[1]
        },
        {
            "name": "marathi_voter_phone",
            "input": "माझे मतदार ओळखपत्र XYZ7654321 आणि मोबाईल +91-9876543210 आहे.",
            "expected_redacted": RedactionEngine.redact_text("माझे मतदार ओळखपत्र XYZ7654321 आणि मोबाईल +91-9876543210 आहे.")[0],
            "log": RedactionEngine.redact_text("माझे मतदार ओळखपत्र XYZ7654321 आणि मोबाईल +91-9876543210 आहे.")[1]
        }
    ]
    with open("migration/golden_vectors/pii_redaction_golden_vector.json", "w", encoding="utf-8") as f:
        json.dump(pii_test_cases, f, indent=2)

    # 3. Diarization Golden Vector
    diarizer = RuleAndAcousticDiarizer()
    test_segments = [
        {"start_ms": 0, "end_ms": 2500, "text": "Are you satisfied with local water supply?"},
        {"start_ms": 2600, "end_ms": 6500, "text": "No, we only get water once every three days."}
    ]
    diarized = await diarizer.diarize(test_segments)
    diarized_json = [
        {"speaker": s.speaker, "start_ms": s.start_ms, "end_ms": s.end_ms, "text": s.text}
        for s in diarized
    ]
    with open("migration/golden_vectors/diarization_golden_vector.json", "w", encoding="utf-8") as f:
        json.dump({"input": test_segments, "output": diarized_json}, f, indent=2)

    # 4. Fraud Engine Specifications & Constants
    fraud_spec = {
        "signals": {
            "MOCK_GPS_DETECTED": {
                "weight": 1.0,
                "threshold": "is_mock == True",
                "score_trigger": "high"
            },
            "DUPLICATE_AUDIO_HASH": {
                "weight": 1.0,
                "threshold": "audio_sha256 in existing_hashes",
                "score_trigger": "high"
            },
            "GPS_ACCURACY_DEGRADED": {
                "weight": 0.35,
                "threshold": "accuracy_m > 50.0"
            },
            "SPEED_ANOMALY": {
                "weight": 0.8,
                "threshold": "calculated_speed_kmh > 120.0"
            },
            "TIMESTAMP_DRIFT": {
                "weight": 0.5,
                "threshold": "abs(recorded_at - uploaded_at) > 86400s (24h)"
            }
        },
        "score_levels": {
            "high": "composite_score >= 0.70 or any fatal signal (MOCK_GPS, DUPLICATE_AUDIO)",
            "medium": "0.35 <= composite_score < 0.70",
            "low": "composite_score < 0.35"
        }
    }
    with open("migration/golden_vectors/fraud_engine_golden_vector.json", "w", encoding="utf-8") as f:
        json.dump(fraud_spec, f, indent=2)

    # 5. Export Header & Checksum Specifications
    sample_csv_data = (
        "survey_id,campaign_id,state,booth_id,ward_id,created_at,uploaded_at,sentiment,topic,evidence_text\r\n"
        "srv-test-01,camp-alpha-1,PROCESSED,Booth-1,Ward-10,2026-10-29T10:00:00+00:00,2026-10-29T10:05:00+00:00,positive,water,Clean water supply reported\r\n"
    )
    sample_csv_sha256 = hashlib.sha256(sample_csv_data.encode("utf-8")).hexdigest()

    export_spec = {
        "csv_format": {
            "delimiter": ",",
            "lineterminator": "\\r\\n",
            "columns": [
                "survey_id", "campaign_id", "state", "booth_id", "ward_id",
                "created_at", "uploaded_at", "sentiment", "topic", "evidence_text"
            ],
            "sample_body": sample_csv_data,
            "sample_sha256": sample_csv_sha256,
            "header_checksum_name": "X-Export-SHA256"
        },
        "json_format": {
            "root": "surveys",
            "header_checksum_name": "X-Export-SHA256"
        },
        "blackout_rules": {
            "statutory_law": "Representation of the People Act 1951, Section 126",
            "window_duration_hours": 48,
            "http_status_when_active": 403,
            "error_code": "BLACKOUT_WINDOW_ACTIVE"
        }
    }
    with open("migration/golden_vectors/exports_golden_vector.json", "w", encoding="utf-8") as f:
        json.dump(export_spec, f, indent=2)

    print("Generated all Golden Vectors successfully in migration/golden_vectors/")

if __name__ == "__main__":
    asyncio.run(main())
