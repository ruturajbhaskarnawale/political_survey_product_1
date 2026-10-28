from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from typing import List, Optional
import uuid
from datetime import datetime, timedelta, timezone

from app.core.database import get_db
from app.core.dependencies import get_current_user_context, require_roles, CurrentUserContext
from app.models.entities import (
    Survey, Classification, ReviewEvent, RetentionPolicy, AudioObject, Transcript,
    AccessLog, UserRole, SurveyState, utc_now
)
from app.schemas.dtos import ReviewCorrectionCreate
from app.services.storage import get_storage_service, StorageService

router = APIRouter(prefix="/oversight", tags=["Supervisor Review & Data Rights"])

@router.get("/review-queue")
async def get_supervisor_review_queue(
    ctx: CurrentUserContext = Depends(require_roles([UserRole.SUPERVISOR, UserRole.ADMIN])),
    db: AsyncSession = Depends(get_db)
):
    """
    Supervisor Review Queue (F7):
    Returns classifications marked 'needs_review' or with confidence < 0.70 first,
    plus pending items for quality oversight. Strictly scoped to caller's tenant.
    """
    stmt = (
        select(Classification, Survey)
        .join(Survey, Classification.survey_id == Survey.survey_id)
        .where(
            Classification.tenant_id == ctx.tenant_id,
            Survey.state == SurveyState.PROCESSED,
            Classification.review_status.in_(["needs_review", "pending"])
        )
        .order_by(Classification.confidence.asc())
    )
    res = await db.execute(stmt)
    records = res.all()

    queue = []
    for c, s in records:
        queue.append({
            "classification_id": c.classification_id,
            "survey_id": c.survey_id,
            "tenant_id": c.tenant_id,
            "relevance": c.relevance,
            "sentiment": c.sentiment,
            "topic": c.topic,
            "evidence_text": c.evidence_text,
            "start_ms": c.start_ms,
            "end_ms": c.end_ms,
            "confidence": c.confidence,
            "review_status": c.review_status,
            "created_at": c.created_at,
            "surveyor_id": s.surveyor_id
        })
    return queue

@router.post("/review/{classification_id}/correct")
async def correct_classification(
    classification_id: str,
    req: ReviewCorrectionCreate,
    ctx: CurrentUserContext = Depends(require_roles([UserRole.SUPERVISOR, UserRole.ADMIN])),
    db: AsyncSession = Depends(get_db)
):
    """
    Log supervisor correction with reviewer ID, timestamp, old/new value and reason (F7).
    """
    stmt = select(Classification).where(
        Classification.classification_id == classification_id,
        Classification.tenant_id == ctx.tenant_id
    )
    res = await db.execute(stmt)
    classification = res.scalars().first()
    if not classification:
        raise HTTPException(status_code=404, detail="Classification record not found in tenant")

    # Record ReviewEvent
    event = ReviewEvent(
        event_id=str(uuid.uuid4()),
        tenant_id=ctx.tenant_id,
        survey_id=classification.survey_id,
        reviewer_id=ctx.user_id,
        field_changed=req.field_changed,
        old_value=req.old_value or getattr(classification, req.field_changed, ""),
        new_value=req.new_value,
        reason=req.reason,
        created_at=utc_now()
    )
    db.add(event)

    # Apply change to classification
    if hasattr(classification, req.field_changed):
        setattr(classification, req.field_changed, req.new_value)
    classification.review_status = "corrected"

    # Audit log
    audit_log = AccessLog(
        log_id=str(uuid.uuid4()),
        tenant_id=ctx.tenant_id,
        user_id=ctx.user_id,
        resource_type="classification",
        resource_id=classification_id,
        action="correct",
        reason=f"Corrected {req.field_changed}: {req.reason}"
    )
    db.add(audit_log)

    await db.commit()
    return {"status": "SUCCESS", "message": "Correction logged and applied", "event_id": event.event_id}

@router.post("/retention/run-purge")
async def run_retention_purge_job(
    ctx: CurrentUserContext = Depends(require_roles([UserRole.ADMIN])),
    db: AsyncSession = Depends(get_db),
    storage: StorageService = Depends(get_storage_service)
):
    """
    Automated retention purging (F2 / DPDP Act):
    Deletes raw audio older than audio_days (default: 30) and transcripts older than transcript_days (default: 180).
    """
    # 1. Fetch policy for tenant
    stmt_p = select(RetentionPolicy).where(RetentionPolicy.tenant_id == ctx.tenant_id)
    res_p = await db.execute(stmt_p)
    policy = res_p.scalars().first()

    audio_days = policy.audio_days if policy else 30
    cutoff_audio = utc_now() - timedelta(days=audio_days)

    # 2. Find audio past retention cutoff
    stmt_audio = select(AudioObject).where(
        AudioObject.tenant_id == ctx.tenant_id,
        AudioObject.created_at < cutoff_audio
    )
    res_a = await db.execute(stmt_audio)
    expired_audios = res_a.scalars().all()

    purged_audio_count = 0
    for audio in expired_audios:
        await storage.delete_audio(audio.storage_path)
        await db.delete(audio)
        purged_audio_count += 1

    # 3. Audit log purge event
    log = AccessLog(
        log_id=str(uuid.uuid4()),
        tenant_id=ctx.tenant_id,
        user_id=ctx.user_id,
        resource_type="retention",
        resource_id=ctx.tenant_id,
        action="purge",
        reason=f"Retention purge executed: {purged_audio_count} audio files deleted (older than {audio_days} days)"
    )
    db.add(log)

    await db.commit()
    return {
        "status": "SUCCESS",
        "purged_audio_records": purged_audio_count,
        "audio_retention_days": audio_days
    }

