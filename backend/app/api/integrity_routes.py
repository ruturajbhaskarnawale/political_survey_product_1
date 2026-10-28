"""
Integrity & Privacy API Routes (F8, F9, F10, F11, F12)
Exposes endpoints for multi-signal fraud scoring, verification callbacks,
speaker diarization, and PII redaction.
Fraud scores and reason codes are strictly restricted from surveyor/client access.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from pydantic import BaseModel
from typing import List, Optional, Dict, Any

from app.core.database import get_db
from app.core.dependencies import get_current_user_context, require_roles, CurrentUserContext
from app.models.entities import Survey, Transcript, FraudScore, VerificationCallback, UserRole
from app.services.integrity.fraud_engine import FraudEngine
from app.services.integrity.callbacks import CallbackService
from app.services.privacy.redaction import RedactionEngine

router = APIRouter(prefix="/integrity", tags=["Integrity & Privacy Tooling"])

class CallbackSampleRequest(BaseModel):
    campaign_id: str
    sample_percentage: Optional[float] = 0.10

class CallbackOutcomeRequest(BaseModel):
    status: str # 'confirmed', 'disputed_ghost', 'wrong_person', 'unreachable'
    notes: Optional[str] = None

class RedactTranscriptResponse(BaseModel):
    survey_id: str
    original_length: int
    redacted_length: int
    redaction_count: int
    redacted_text: str

@router.post("/surveys/{survey_id}/fraud-evaluate", summary="Run multi-signal fraud evaluation")
async def evaluate_fraud(
    survey_id: str,
    db: AsyncSession = Depends(get_db),
    user: CurrentUserContext = Depends(require_roles([UserRole.SUPERVISOR, UserRole.ADMIN]))
):
    try:
        result = await FraudEngine.evaluate_survey(db, user.tenant_id, survey_id)
        return {
            "survey_id": survey_id,
            "level": result.level,
            "composite_score": result.composite_score,
            "signals": result.signals,
            "reasons": result.reasons
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

@router.get("/surveys/{survey_id}/fraud-score", summary="Get fraud score for survey")
async def get_fraud_score(
    survey_id: str,
    db: AsyncSession = Depends(get_db),
    user: CurrentUserContext = Depends(require_roles([UserRole.SUPERVISOR, UserRole.ADMIN]))
):
    # F8: Strictly restricted from surveyors (enforced by require_roles)
    score_res = await db.execute(
        select(FraudScore).where(
            and_(FraudScore.tenant_id == user.tenant_id, FraudScore.survey_id == survey_id)
        )
    )
    score = score_res.scalar_one_or_none()
    if not score:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No fraud evaluation found for survey {survey_id}"
        )

    return {
        "survey_id": score.survey_id,
        "level": score.level,
        "reasons": score.reasons,
        "calibration_version": score.calibration_version,
        "computed_at": score.computed_at.isoformat()
    }

@router.post("/callbacks/sample", summary="Generate stratified verification callback sample")
async def generate_callback_sample(
    req: CallbackSampleRequest,
    db: AsyncSession = Depends(get_db),
    user: CurrentUserContext = Depends(require_roles([UserRole.SUPERVISOR, UserRole.ADMIN]))
):
    callbacks = await CallbackService.generate_stratified_sample(
        session=db,
        tenant_id=user.tenant_id,
        campaign_id=req.campaign_id,
        sample_percentage=req.sample_percentage or 0.10
    )

    return {
        "campaign_id": req.campaign_id,
        "sampled_count": len(callbacks),
        "callbacks": [
            {
                "callback_id": c.callback_id,
                "survey_id": c.survey_id,
                "status": c.status,
                "sampling_reason": c.sampling_reason
            }
            for c in callbacks
        ]
    }

@router.get("/callbacks", summary="List pending verification callbacks")
async def list_callbacks(
    db: AsyncSession = Depends(get_db),
    user: CurrentUserContext = Depends(require_roles([UserRole.SUPERVISOR, UserRole.ADMIN]))
):
    cb_res = await db.execute(
        select(VerificationCallback).where(VerificationCallback.tenant_id == user.tenant_id)
    )
    callbacks = cb_res.scalars().all()

    return [
        {
            "callback_id": c.callback_id,
            "survey_id": c.survey_id,
            "status": c.status,
            "sampling_reason": c.sampling_reason,
            "outcome_notes": c.outcome_notes,
            "completed_at": c.completed_at.isoformat() if c.completed_at else None
        }
        for c in callbacks
    ]

@router.post("/callbacks/{callback_id}/outcome", summary="Log verification callback outcome")
async def log_callback_outcome(
    callback_id: str,
    req: CallbackOutcomeRequest,
    db: AsyncSession = Depends(get_db),
    user: CurrentUserContext = Depends(require_roles([UserRole.SUPERVISOR, UserRole.ADMIN]))
):
    try:
        updated = await CallbackService.log_outcome(
            session=db,
            tenant_id=user.tenant_id,
            callback_id=callback_id,
            supervisor_id=user.user_id,
            status=req.status,
            outcome_notes=req.notes
        )
        return {
            "callback_id": updated.callback_id,
            "status": updated.status,
            "outcome_notes": updated.outcome_notes,
            "completed_at": updated.completed_at.isoformat() if updated.completed_at else None
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

@router.post("/surveys/{survey_id}/redact-pii", response_model=RedactTranscriptResponse, summary="Redact PII from transcript")
async def redact_transcript(
    survey_id: str,
    db: AsyncSession = Depends(get_db),
    user: CurrentUserContext = Depends(get_current_user_context)
):
    # Fetch transcript
    tr_res = await db.execute(
        select(Transcript).where(
            and_(Transcript.tenant_id == user.tenant_id, Transcript.survey_id == survey_id)
        )
    )
    tr = tr_res.scalar_one_or_none()
    if not tr:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Transcript for survey {survey_id} not found"
        )

    redacted_text, log = RedactionEngine.redact_text(tr.original_text)
    redacted_segments = RedactionEngine.redact_segments(tr.segments)

    tr.redacted_text = redacted_text
    tr.segments = redacted_segments
    await db.commit()

    return RedactTranscriptResponse(
        survey_id=survey_id,
        original_length=len(tr.original_text),
        redacted_length=len(redacted_text),
        redaction_count=len(log),
        redacted_text=redacted_text
    )
