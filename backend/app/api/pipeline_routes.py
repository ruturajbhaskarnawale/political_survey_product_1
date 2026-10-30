from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List, Dict, Any

from app.core.database import get_db
from app.core.dependencies import get_current_user_context, CurrentUserContext
from app.models.entities import Survey, Transcript, Classification, AudioObject, SurveyState
from app.services.storage import get_storage_service, StorageService
from app.services.ai.adapters import OpenAISpeechProvider, OpenAIClassifierProvider, get_classifier_provider
from app.services.ai.pipeline import process_survey_pipeline

router = APIRouter(prefix="/surveys", tags=["AI Pipeline & Results"])

@router.post("/{survey_id}/process")
async def trigger_survey_processing(
    survey_id: str,
    ctx: CurrentUserContext = Depends(get_current_user_context),
    db: AsyncSession = Depends(get_db),
    storage: StorageService = Depends(get_storage_service)
):
    """
    Trigger AI transcription and evidence-linking pipeline asynchronously (F1, F3, F4).
    """
    speech_provider = OpenAISpeechProvider()
    classifier_provider = get_classifier_provider()

    success = await process_survey_pipeline(
        survey_id=survey_id,
        tenant_id=ctx.tenant_id,
        db=db,
        storage=storage,
        speech_provider=speech_provider,
        classifier_provider=classifier_provider
    )

    if not success:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Processing failed: check survey status or uploaded audio existence"
        )

    return {"status": "SUCCESS", "message": "Survey audio transcribed and classified with timestamped evidence"}

@router.get("/{survey_id}/results")
async def get_survey_results(
    survey_id: str,
    ctx: CurrentUserContext = Depends(get_current_user_context),
    db: AsyncSession = Depends(get_db)
):
    """
    Retrieve structured results with timestamped clips and green/red classifications (F1, F3, F4).
    """
    # 1. Verify survey in tenant
    stmt_s = select(Survey).where(Survey.survey_id == survey_id, Survey.tenant_id == ctx.tenant_id)
    res_s = await db.execute(stmt_s)
    survey = res_s.scalars().first()
    if not survey:
        raise HTTPException(status_code=404, detail="Survey not found in tenant scope")

    # 2. Get transcript
    stmt_t = select(Transcript).where(Transcript.survey_id == survey_id, Transcript.tenant_id == ctx.tenant_id)
    res_t = await db.execute(stmt_t)
    transcript = res_t.scalars().first()

    # 3. Get classifications
    stmt_c = select(Classification).where(Classification.survey_id == survey_id, Classification.tenant_id == ctx.tenant_id)
    res_c = await db.execute(stmt_c)
    classifications = res_c.scalars().all()

    return {
        "survey_id": survey.survey_id,
        "tenant_id": survey.tenant_id,
        "state": survey.state.value,
        "transcript": {
            "language": transcript.language if transcript else None,
            "original_text": transcript.original_text if transcript else None,
            "translated_text": transcript.translated_text if transcript else None,
            "segments": transcript.segments if transcript else [],
            "model_version": transcript.model_version if transcript else None,
        } if transcript else None,
        "classifications": [
            {
                "classification_id": c.classification_id,
                "relevance": c.relevance,
                "sentiment": c.sentiment,
                "topic": c.topic,
                "evidence_text": c.evidence_text,
                "start_ms": c.start_ms,
                "end_ms": c.end_ms,
                "confidence": c.confidence,
                "review_status": c.review_status,
                "model_version": c.model_version,
                "prompt_version": c.prompt_version,
            }
            for c in classifications
        ]
    }

