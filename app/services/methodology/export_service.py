"""
Multi-Format Export Service & Publication Guardrail (F17, F18)
Generates verified CSV, JSON, and ODK exports with SHA-256 hash manifests.
Enforces election silent period blackout windows under RPA 1951 Section 126.
"""
import io
import csv
import json
import hashlib
from datetime import datetime, timezone
from typing import Dict, Any, List, Tuple
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_

from app.models.entities import Survey, Campaign, Classification, Transcript, AudioObject, FraudScore, AccessLog

class BlackoutViolationError(Exception):
    """Raised when an export is attempted during an active election silent period."""
    pass

class ExportService:
    @classmethod
    def check_publication_blackout(cls, campaign: Campaign):
        """
        F17: Publication Guardrail.
        Blocks exports during election silent periods (48h prior to polling close).
        """
        now = datetime.now(timezone.utc)
        if campaign.blackout_start and campaign.blackout_end:
            # Normalize campaign timestamps to UTC if naive
            start = campaign.blackout_start if campaign.blackout_start.tzinfo else campaign.blackout_start.replace(tzinfo=timezone.utc)
            end = campaign.blackout_end if campaign.blackout_end.tzinfo else campaign.blackout_end.replace(tzinfo=timezone.utc)
            if start <= now <= end:
                raise BlackoutViolationError(
                    f"Export blocked: Active election silent period / publication blackout in effect until {end.isoformat()}."
                )

    @classmethod
    async def generate_export(
        cls,
        session: AsyncSession,
        tenant_id: str,
        campaign_id: str,
        format_type: str = "csv"
    ) -> Tuple[str, str, str]: # (content_string, mime_type, sha256_hash)
        camp_res = await session.execute(
            select(Campaign).where(and_(Campaign.tenant_id == tenant_id, Campaign.campaign_id == campaign_id))
        )
        campaign = camp_res.scalar_one_or_none()
        if not campaign:
            raise ValueError(f"Campaign {campaign_id} not found")

        # Check guardrail
        cls.check_publication_blackout(campaign)

        # Fetch surveys, transcripts, classifications, and fraud scores
        surveys_query = await session.execute(
            select(Survey, Transcript, FraudScore, AudioObject)
            .outerjoin(Transcript, Survey.survey_id == Transcript.survey_id)
            .outerjoin(FraudScore, Survey.survey_id == FraudScore.survey_id)
            .outerjoin(AudioObject, Survey.survey_id == AudioObject.survey_id)
            .where(and_(Survey.tenant_id == tenant_id, Survey.campaign_id == campaign_id))
        )
        rows = surveys_query.all()

        if format_type.lower() == "csv":
            output = io.StringIO()
            writer = csv.writer(output)
            writer.writerow([
                "survey_id", "created_at", "booth_id", "surveyor_id",
                "audio_sha256", "language", "redacted_transcript",
                "fraud_level", "fraud_reasons"
            ])
            for survey, transcript, fraud_score, audio in rows:
                writer.writerow([
                    survey.survey_id,
                    survey.created_at.isoformat() if survey.created_at else "",
                    survey.booth_id or "unassigned",
                    survey.surveyor_id or "",
                    audio.sha256_hash if audio else "",
                    transcript.language if transcript else "",
                    (transcript.redacted_text or transcript.original_text or "") if transcript else "",
                    fraud_score.level if fraud_score else "unscored",
                    ";".join(fraud_score.reasons) if fraud_score and fraud_score.reasons else ""
                ])
            content = output.getvalue()
            mime_type = "text/csv"

        elif format_type.lower() == "odk":
            # ODK / KoboToolbox submission-compatible JSON format
            odk_records = []
            for survey, transcript, fraud_score, audio in rows:
                odk_records.append({
                    "form_id": f"campaign_{campaign_id}",
                    "instance_id": survey.survey_id,
                    "submission_time": survey.created_at.isoformat() if survey.created_at else "",
                    "enumerator_id": survey.surveyor_id,
                    "geostamp": survey.booth_id or "",
                    "audio_attachment_hash": audio.sha256_hash if audio else None,
                    "audit_meta": {
                        "fraud_level": fraud_score.level if fraud_score else "unscored",
                        "language": transcript.language if transcript else "unknown"
                    },
                    "survey_content": {
                        "transcript": transcript.redacted_text if transcript and transcript.redacted_text else (transcript.original_text if transcript else None)
                    }
                })
            content = json.dumps({"odk_submissions": odk_records}, indent=2)
            mime_type = "application/json"

        else: # Standard JSON format
            json_records = []
            for survey, transcript, fraud_score, audio in rows:
                json_records.append({
                    "survey_id": survey.survey_id,
                    "created_at": survey.created_at.isoformat() if survey.created_at else "",
                    "booth_id": survey.booth_id,
                    "surveyor_id": survey.surveyor_id,
                    "state": survey.state.value if hasattr(survey.state, "value") else str(survey.state),
                    "audio_sha256": audio.sha256_hash if audio else None,
                    "transcript": {
                        "language": transcript.language if transcript else None,
                        "text": transcript.redacted_text if transcript and transcript.redacted_text else (transcript.original_text if transcript else None)
                    },
                    "fraud": {
                        "level": fraud_score.level if fraud_score else "unscored",
                        "reasons": fraud_score.reasons if fraud_score else []
                    }
                })
            content = json.dumps({"campaign_id": campaign_id, "surveys": json_records}, indent=2)
            mime_type = "application/json"

        # Compute integrity hash manifest
        content_sha256 = hashlib.sha256(content.encode("utf-8")).hexdigest()

        return content, mime_type, content_sha256

