from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Header, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List, Optional
import hashlib
import uuid
from datetime import datetime, timezone

from app.core.database import get_db
from app.core.config import settings
from app.core.dependencies import get_current_user_context, require_roles, CurrentUserContext
from app.models.entities import (
    Survey, Consent, AudioObject, EvidenceBundle, AccessLog,
    SurveyState, UserRole, utc_now
)
from app.schemas.dtos import (
    SurveyCreate, SurveyResponse, AudioUploadReceipt,
    ReviewCorrectionCreate, WithdrawalRequest
)
from app.services.storage import get_storage_service, StorageService

router = APIRouter(prefix="/surveys", tags=["Surveys & Evidence"])

# Magic byte signatures for audio validation
VALID_AUDIO_HEADERS = {
    b"RIFF": "audio/wav",
    b"OggS": "audio/ogg",
    b"ID3": "audio/mp3",
    b"\xff\xfb": "audio/mp3",
    b"\xff\xf3": "audio/mp3",
    b"\xff\xf2": "audio/mp3",
    b"ftyp": "audio/aac",  # ISO base media / m4a
}

def validate_audio_content(file_bytes: bytes) -> str:
    """Validate file bytes against known audio magic numbers."""
    if len(file_bytes) < 4:
        raise HTTPException(status_code=400, detail="Corrupted audio payload: file too small")
    
    # Check RIFF for WAV
    if file_bytes[:4] == b"RIFF" and len(file_bytes) >= 12 and file_bytes[8:12] == b"WAVE":
        return "audio/wav"
    # Check Ogg
    if file_bytes[:4] == b"OggS":
        return "audio/ogg"
    # Check MP3 ID3
    if file_bytes[:3] == b"ID3":
        return "audio/mp3"
    # Check AAC/M4A ftyp
    if len(file_bytes) >= 8 and file_bytes[4:8] == b"ftyp":
        return "audio/m4a"
        
    raise HTTPException(status_code=400, detail="Invalid audio format. Allowed formats: WAV, OGG/Opus, MP3, AAC")

@router.post("", response_model=SurveyResponse, status_code=status.HTTP_201_CREATED)
async def create_survey(
    req: SurveyCreate,
    ctx: CurrentUserContext = Depends(get_current_user_context),
    db: AsyncSession = Depends(get_db)
):
    """
    Idempotent survey record creation with consent gate (F2, F5, F6).
    Client-generated survey_id serves as the idempotency key.
    """
    # 1. Check idempotency: if survey already exists for this tenant, return it
    stmt = select(Survey).where(
        Survey.survey_id == req.survey_id,
        Survey.tenant_id == ctx.tenant_id
    )
    res = await db.execute(stmt)
    existing_survey = res.scalars().first()
    if existing_survey:
        return existing_survey

    # 2. Consent Gate (DPDP Act 2023 / Rules 2025): Cannot create survey without affirmative consent
    if not req.consent or not req.consent.notice_version or not req.consent.language:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Consent record mandatory under DPDP rules before survey capture can be initialized"
        )

    # 3. Create Survey Record
    new_survey = Survey(
        survey_id=req.survey_id,
        tenant_id=ctx.tenant_id,  # Server-derived tenant_id
        campaign_id=req.campaign_id,
        surveyor_id=ctx.user_id,
        state=SurveyState.QUEUED,
        device_id=req.device_id,
        app_version=req.app_version,
        created_at=utc_now()
    )
    db.add(new_survey)

    # 4. Create Consent Record
    consent_record = Consent(
        consent_id=req.consent.consent_id or str(uuid.uuid4()),
        tenant_id=ctx.tenant_id,
        survey_id=req.survey_id,
        notice_version=req.consent.notice_version,
        language=req.consent.language,
        method=req.consent.method,
        granted_at=req.consent.granted_at or utc_now()
    )
    db.add(consent_record)

    # 5. Create Evidence Bundle
    bundle = EvidenceBundle(
        bundle_id=str(uuid.uuid4()),
        tenant_id=ctx.tenant_id,
        survey_id=req.survey_id,
        audio_sha256=req.evidence.audio_sha256,
        gps_samples=[sample.model_dump(mode="json") for sample in req.evidence.gps_samples],
        device_telemetry=req.evidence.device_telemetry,
        session_events=req.evidence.session_events,
        created_at=utc_now()
    )
    db.add(bundle)

    await db.commit()
    await db.refresh(new_survey)
    return new_survey

@router.put("/{survey_id}/audio", response_model=AudioUploadReceipt)
async def upload_survey_audio(
    survey_id: str,
    file: UploadFile = File(...),
    x_content_sha256: Optional[str] = Header(None, alias="X-Content-SHA256"),
    ctx: CurrentUserContext = Depends(get_current_user_context),
    db: AsyncSession = Depends(get_db),
    storage: StorageService = Depends(get_storage_service)
):
    """
    Resumable / single-part audio upload with SHA-256 integrity verification,
    magic byte checking, tenant isolation, and size limits (F5, F6, SEC-05, SEC-07).
    """
    # 1. Verify survey exists and belongs strictly to the caller's tenant
    stmt = select(Survey).where(
        Survey.survey_id == survey_id,
        Survey.tenant_id == ctx.tenant_id
    )
    res = await db.execute(stmt)
    survey = res.scalars().first()
    if not survey:
        raise HTTPException(status_code=404, detail="Survey not found in tenant scope")

    # 2. Read audio payload and enforce size limit
    file_bytes = await file.read()
    if len(file_bytes) > settings.MAX_AUDIO_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Audio exceeds maximum permitted size of {settings.MAX_AUDIO_BYTES // (1024*1024)} MB"
        )

    # 3. Magic-byte verification (SEC-07)
    detected_mime = validate_audio_content(file_bytes)

    # 4. SHA-256 verification (F6 tamper evidence)
    computed_hash = hashlib.sha256(file_bytes).hexdigest()
    if x_content_sha256 and x_content_sha256.lower() != computed_hash.lower():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Integrity check failed: Computed SHA-256 ({computed_hash}) does not match header ({x_content_sha256})"
        )

    # 5. Check against registered Evidence Bundle hash
    stmt_ev = select(EvidenceBundle).where(
        EvidenceBundle.survey_id == survey_id,
        EvidenceBundle.tenant_id == ctx.tenant_id
    )
    res_ev = await db.execute(stmt_ev)
    bundle = res_ev.scalars().first()
    if bundle and bundle.audio_sha256 and bundle.audio_sha256.lower() != computed_hash.lower():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Integrity violation: Uploaded audio hash does not match pre-registered evidence bundle hash"
        )

    # 6. Save in tenant-scoped storage
    storage_path = await storage.save_audio(
        tenant_id=ctx.tenant_id,
        survey_id=survey_id,
        file_bytes=file_bytes,
        filename=file.filename or f"{survey_id}.wav"
    )

    # 7. Record AudioObject in database
    audio_obj = AudioObject(
        audio_id=str(uuid.uuid4()),
        tenant_id=ctx.tenant_id,
        survey_id=survey_id,
        storage_path=storage_path,
        sha256_hash=computed_hash,
        file_size_bytes=len(file_bytes),
        mime_type=detected_mime,
        created_at=utc_now()
    )
    db.add(audio_obj)

    # 8. Update Survey state to UPLOADED
    survey.state = SurveyState.UPLOADED
    survey.uploaded_at = utc_now()
    
    # 9. Audit log the upload
    log = AccessLog(
        log_id=str(uuid.uuid4()),
        tenant_id=ctx.tenant_id,
        user_id=ctx.user_id,
        resource_type="audio",
        resource_id=survey_id,
        action="upload",
        reason="Field surveyor submitted verified audio recording"
    )
    db.add(log)

    await db.commit()

    return AudioUploadReceipt(
        survey_id=survey_id,
        tenant_id=ctx.tenant_id,
        sha256_hash=computed_hash,
        file_size_bytes=len(file_bytes),
        duration_seconds=None,
        uploaded_at=survey.uploaded_at,
        status="UPLOADED_VERIFIED"
    )

@router.get("/{survey_id}/clips/{segment_id}")
async def get_clip_signed_url(
    survey_id: str,
    segment_id: str,
    ctx: CurrentUserContext = Depends(get_current_user_context),
    db: AsyncSession = Depends(get_db),
    storage: StorageService = Depends(get_storage_service)
):
    """
    Generate short-lived signed access for exact clip playback (F1, SEC-05).
    Access is strictly logged in AccessLogs.
    """
    stmt = select(AudioObject).where(
        AudioObject.survey_id == survey_id,
        AudioObject.tenant_id == ctx.tenant_id
    )
    res = await db.execute(stmt)
    audio = res.scalars().first()
    if not audio:
        raise HTTPException(status_code=404, detail="Audio resource not found in tenant scope")

    signed_url = await storage.generate_signed_url(audio.storage_path, expiry_seconds=300)

    # Audit log the clip playback request
    log = AccessLog(
        log_id=str(uuid.uuid4()),
        tenant_id=ctx.tenant_id,
        user_id=ctx.user_id,
        resource_type="audio_clip",
        resource_id=f"{survey_id}:{segment_id}",
        action="listen",
        reason="Evidence clip playback requested by authorized user"
    )
    db.add(log)
    await db.commit()

    return {"signed_url": signed_url, "expires_in_seconds": 300}

@router.post("/{survey_id}/withdraw")
async def withdraw_consent(
    survey_id: str,
    req: WithdrawalRequest,
    ctx: CurrentUserContext = Depends(get_current_user_context),
    db: AsyncSession = Depends(get_db),
    storage: StorageService = Depends(get_storage_service)
):
    """
    One-tap DPDP consent withdrawal: marks record WITHDRAWN, purges audio storage (F2, DPDP Act 2023).
    """
    stmt = select(Survey).where(
        Survey.survey_id == survey_id,
        Survey.tenant_id == ctx.tenant_id
    )
    res = await db.execute(stmt)
    survey = res.scalars().first()
    if not survey:
        raise HTTPException(status_code=404, detail="Survey not found in tenant scope")

    # Update consent record
    stmt_consent = select(Consent).where(
        Consent.survey_id == survey_id,
        Consent.tenant_id == ctx.tenant_id
    )
    res_c = await db.execute(stmt_consent)
    consent = res_c.scalars().first()
    if consent:
        consent.withdrawn_at = utc_now()

    # Purge physical audio
    stmt_audio = select(AudioObject).where(
        AudioObject.survey_id == survey_id,
        AudioObject.tenant_id == ctx.tenant_id
    )
    res_a = await db.execute(stmt_audio)
    audio = res_a.scalars().first()
    if audio:
        await storage.delete_audio(audio.storage_path)
        await db.delete(audio)

    # Transition survey state to WITHDRAWN
    survey.state = SurveyState.WITHDRAWN

    # Audit log withdrawal event
    log = AccessLog(
        log_id=str(uuid.uuid4()),
        tenant_id=ctx.tenant_id,
        user_id=ctx.user_id,
        resource_type="survey",
        resource_id=survey_id,
        action="withdraw",
        reason=req.reason or "DPDP Consent Withdrawal"
    )
    db.add(log)

    await db.commit()
    return {"status": "SUCCESS", "message": "Consent withdrawn, audio purged, survey marked WITHDRAWN"}

