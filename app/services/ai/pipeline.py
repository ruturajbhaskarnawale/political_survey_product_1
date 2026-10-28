from typing import List, Optional
import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.models.entities import (
    Survey, AudioObject, Transcript, Classification, AccessLog,
    SurveyState, utc_now
)
from app.services.ai.interfaces import SpeechProvider, ClassifierProvider
from app.services.storage import StorageService

async def process_survey_pipeline(
    survey_id: str,
    tenant_id: str,
    db: AsyncSession,
    storage: StorageService,
    speech_provider: SpeechProvider,
    classifier_provider: ClassifierProvider,
    language: Optional[str] = None
) -> bool:
    """
    Executes the evidence-linking AI pipeline:
    1. Loads uploaded audio from tenant storage
    2. Runs SpeechProvider with timestamped segment extraction
    3. Runs ClassifierProvider with schema validation & prompt injection protection
    4. Persists Transcript and Classifications with model & prompt versions
    5. Transitions survey state to PROCESSED
    """
    # 1. Fetch survey
    stmt_s = select(Survey).where(Survey.survey_id == survey_id, Survey.tenant_id == tenant_id)
    res_s = await db.execute(stmt_s)
    survey = res_s.scalars().first()
    if not survey:
        return False

    # 2. Fetch audio object
    stmt_a = select(AudioObject).where(AudioObject.survey_id == survey_id, AudioObject.tenant_id == tenant_id)
    res_a = await db.execute(stmt_a)
    audio = res_a.scalars().first()
    if not audio:
        survey.state = SurveyState.FAILED_NEEDS_ATTENTION
        await db.commit()
        return False

    survey.state = SurveyState.PROCESSING
    await db.commit()

    # 3. Read audio bytes
    audio_bytes = await storage.get_audio(audio.storage_path)

    # 4. Transcribe with timestamps
    transcription = await speech_provider.transcribe(audio_bytes, language=language)

    # 5. Persist Transcript
    transcript_entity = Transcript(
        transcript_id=str(uuid.uuid4()),
        tenant_id=tenant_id,
        survey_id=survey_id,
        language=transcription.language,
        original_text=transcription.original_text,
        translated_text=transcription.translated_text,
        segments=[s.model_dump() for s in transcription.segments],
        model_name=transcription.model_name,
        model_version=transcription.model_version,
        created_at=utc_now()
    )
    db.add(transcript_entity)

    # 6. Structured Non-Partisan Classification
    classifications = await classifier_provider.classify_segments(transcription)

    for item in classifications:
        classification_entity = Classification(
            classification_id=str(uuid.uuid4()),
            tenant_id=tenant_id,
            survey_id=survey_id,
            relevance=item.relevance,
            sentiment=item.sentiment,
            topic=item.topic,
            evidence_text=item.evidence_text,
            start_ms=item.start_ms,
            end_ms=item.end_ms,
            confidence=item.confidence,
            model_version=item.model_version,
            prompt_version=item.prompt_version,
            review_status="pending" if item.confidence >= 0.70 else "needs_review",
            created_at=utc_now()
        )
        db.add(classification_entity)

    # 7. Update survey to PROCESSED
    survey.state = SurveyState.PROCESSED
    survey.processed_at = utc_now()

    # 8. Access / pipeline audit log
    log = AccessLog(
        log_id=str(uuid.uuid4()),
        tenant_id=tenant_id,
        user_id=survey.surveyor_id,
        resource_type="pipeline",
        resource_id=survey_id,
        action="ai_process",
        reason=f"Processed with {transcription.model_version} & {classifications[0].model_version if classifications else 'none'}"
    )
    db.add(log)

    await db.commit()
    return True

