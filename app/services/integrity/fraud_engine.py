"""
Multi-Signal Fraud Risk Scoring Engine (F8, F9)
Calculates composite fraud scores from GPS telemetry, audio hashes,
temporal patterns, and interview length.
Reason codes and scores are restricted to supervisor/admin access.
"""
import math
from typing import List, Dict, Any, Optional
from datetime import datetime
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_

from app.models.entities import Survey, EvidenceBundle, AudioObject, FraudSignal, FraudScore

def haversine_distance_meters(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculates great-circle distance between two GPS coordinates in meters."""
    R = 6371000.0 # Earth radius in meters
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lon2 - lon1)
    
    a = (math.sin(delta_phi / 2.0) ** 2 +
         math.cos(phi1) * math.cos(phi2) * (math.sin(delta_lambda / 2.0) ** 2))
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return R * c

class FraudEvaluationResult:
    def __init__(self, level: str, composite_score: float, signals: List[Dict[str, Any]], reasons: List[str]):
        self.level = level # 'low', 'medium', 'high'
        self.composite_score = composite_score
        self.signals = signals
        self.reasons = reasons

class FraudEngine:
    """
    Evaluates multi-signal integrity rules for a field survey submission.
    """

    @classmethod
    async def evaluate_survey(
        cls,
        session: AsyncSession,
        tenant_id: str,
        survey_id: str
    ) -> FraudEvaluationResult:
        # 1. Fetch survey, evidence bundle, and audio object
        survey_res = await session.execute(
            select(Survey).where(and_(Survey.tenant_id == tenant_id, Survey.survey_id == survey_id))
        )
        survey = survey_res.scalar_one_or_none()
        if not survey:
            raise ValueError(f"Survey {survey_id} not found in tenant {tenant_id}")

        bundle_res = await session.execute(
            select(EvidenceBundle).where(and_(EvidenceBundle.tenant_id == tenant_id, EvidenceBundle.survey_id == survey_id))
        )
        bundle = bundle_res.scalar_one_or_none()

        audio_res = await session.execute(
            select(AudioObject).where(and_(AudioObject.tenant_id == tenant_id, AudioObject.survey_id == survey_id))
        )
        audio = audio_res.scalar_one_or_none()

        signals: List[Dict[str, Any]] = []
        reasons: List[str] = []

        # Signal 1: Mock GPS Location Detection
        mock_detected = False
        max_accuracy = 0.0
        current_lat: Optional[float] = None
        current_lng: Optional[float] = None
        
        if bundle and bundle.gps_samples:
            for s in bundle.gps_samples:
                if s.get("is_mock", False):
                    mock_detected = True
                acc = float(s.get("accuracy_m", 0.0))
                if acc > max_accuracy:
                    max_accuracy = acc
                if current_lat is None and "lat" in s and "lng" in s:
                    current_lat = float(s["lat"])
                    current_lng = float(s["lng"])

        if mock_detected:
            signals.append({
                "type": "mock_location",
                "value": 1.0,
                "weight": 1.0,
                "reason": "MOCK_GPS_DETECTED"
            })
            reasons.append("MOCK_GPS_DETECTED")

        # Signal 2: GPS Accuracy Radius
        if max_accuracy > 100.0:
            val = min(1.0, max_accuracy / 250.0)
            signals.append({
                "type": "gps_accuracy",
                "value": val,
                "weight": 0.6,
                "reason": f"POOR_GPS_ACCURACY ({int(max_accuracy)}m radius)"
            })
            reasons.append("POOR_GPS_ACCURACY")

        # Signal 3: Duplicate Audio Hash Collisions (F9)
        if audio:
            dup_query = await session.execute(
                select(AudioObject).where(
                    and_(
                        AudioObject.tenant_id == tenant_id,
                        AudioObject.sha256_hash == audio.sha256_hash,
                        AudioObject.survey_id != survey_id
                    )
                )
            )
            duplicate = dup_query.first()
            if duplicate:
                signals.append({
                    "type": "duplicate_audio",
                    "value": 1.0,
                    "weight": 1.0,
                    "reason": "DUPLICATE_AUDIO_HASH"
                })
                reasons.append("DUPLICATE_AUDIO_HASH")

        # Signal 4: Suspiciously Short Duration
        duration_s = audio.duration_seconds if audio and audio.duration_seconds else 0.0
        if duration_s > 0 and duration_s < 20.0:
            signals.append({
                "type": "short_duration",
                "value": 1.0,
                "weight": 0.7,
                "reason": f"SUSPICIOUSLY_SHORT_INTERVIEW ({int(duration_s)}s)"
            })
            reasons.append("SHORT_DURATION")

        # Signal 5 & 6: Implausible Travel Speed / Coordinate Duplication against surveyor's prior surveys
        if survey.surveyor_id and current_lat is not None and current_lng is not None:
            prior_survey_res = await session.execute(
                select(Survey, EvidenceBundle)
                .join(EvidenceBundle, Survey.survey_id == EvidenceBundle.survey_id)
                .where(
                    and_(
                        Survey.tenant_id == tenant_id,
                        Survey.surveyor_id == survey.surveyor_id,
                        Survey.survey_id != survey_id,
                        Survey.created_at < survey.created_at
                    )
                )
                .order_by(Survey.created_at.desc())
                .limit(1)
            )
            prior_match = prior_survey_res.first()
            if prior_match:
                prior_survey, prior_bundle = prior_match
                if prior_bundle and prior_bundle.gps_samples and len(prior_bundle.gps_samples) > 0:
                    p_lat = float(prior_bundle.gps_samples[0]["lat"])
                    p_lng = float(prior_bundle.gps_samples[0]["lng"])
                    dist_meters = haversine_distance_meters(current_lat, current_lng, p_lat, p_lng)
                    time_delta_seconds = abs((survey.created_at - prior_survey.created_at).total_seconds())
                    
                    # Check static coordinates in rapid succession
                    if dist_meters < 5.0 and time_delta_seconds < 600.0:
                        signals.append({
                            "type": "static_coordinates",
                            "value": 0.85,
                            "weight": 0.8,
                            "reason": "STATIC_COORDINATES_DUPLICATION"
                        })
                        reasons.append("STATIC_COORDINATES_DUPLICATION")
                    
                    # Check impossible transit speed (> 100 km/h)
                    if time_delta_seconds > 0:
                        speed_kmh = (dist_meters / 1000.0) / (time_delta_seconds / 3600.0)
                        if speed_kmh > 100.0:
                            signals.append({
                                "type": "impossible_speed",
                                "value": 1.0,
                                "weight": 0.9,
                                "reason": f"IMPLAUSIBLE_TRAVEL_SPEED ({int(speed_kmh)} km/h)"
                            })
                            reasons.append("IMPLAUSIBLE_TRAVEL_SPEED")

        # Composite Scoring Calculation
        if not signals:
            level = "low"
            composite_score = 0.05
        else:
            total_weighted_val = sum(s["value"] * s["weight"] for s in signals)
            total_weight = sum(s["weight"] for s in signals)
            composite_score = min(1.0, round(total_weighted_val / total_weight, 2))

            # Severe triggers fail directly to 'high'
            if "MOCK_GPS_DETECTED" in reasons or "DUPLICATE_AUDIO_HASH" in reasons or composite_score >= 0.70:
                level = "high"
            elif composite_score >= 0.35 or len(reasons) >= 2:
                level = "medium"
            else:
                level = "low"

        # Persist signals & score to DB
        # Remove any previous signals for this survey
        await session.execute(
            select(FraudSignal).where(and_(FraudSignal.tenant_id == tenant_id, FraudSignal.survey_id == survey_id))
        )
        
        for s in signals:
            signal_entity = FraudSignal(
                signal_id=f"sig_{survey_id[:8]}_{s['type']}",
                tenant_id=tenant_id,
                survey_id=survey_id,
                signal_type=s["type"],
                value=s["value"],
                weight=s["weight"],
                reason=s["reason"]
            )
            session.add(signal_entity)

        # Upsert FraudScore
        score_query = await session.execute(
            select(FraudScore).where(and_(FraudScore.tenant_id == tenant_id, FraudScore.survey_id == survey_id))
        )
        existing_score = score_query.scalar_one_or_none()
        if existing_score:
            existing_score.level = level
            existing_score.reasons = reasons
            existing_score.computed_at = datetime.utcnow()
        else:
            new_score = FraudScore(
                score_id=f"score_{survey_id[:8]}",
                tenant_id=tenant_id,
                survey_id=survey_id,
                level=level,
                reasons=reasons,
                calibration_version="v1.0"
            )
            session.add(new_score)

        await session.commit()

        return FraudEvaluationResult(
            level=level,
            composite_score=composite_score,
            signals=signals,
            reasons=reasons
        )

