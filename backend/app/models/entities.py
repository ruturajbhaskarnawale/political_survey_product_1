from datetime import datetime, timezone
import enum
from sqlalchemy import (
    Column, String, Integer, Float, Boolean, DateTime, ForeignKey, 
    Text, Enum, JSON, Index, UniqueConstraint
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship
from app.core.database import Base

# Universal JSON type: Maps to native binary JSONB on PostgreSQL
JSONType = JSON().with_variant(JSONB, "postgresql")

def utc_now():
    return datetime.now(timezone.utc)

class UserRole(str, enum.Enum):
    SURVEYOR = "surveyor"
    SUPERVISOR = "supervisor"
    ANALYST = "analyst"
    ADMIN = "admin"

class SurveyState(str, enum.Enum):
    DRAFT = "DRAFT"
    RECORDED = "RECORDED"
    QUEUED = "QUEUED"
    UPLOADING = "UPLOADING"
    UPLOADED = "UPLOADED"
    PROCESSING = "PROCESSING"
    PROCESSED = "PROCESSED"
    FAILED_RETRYABLE = "FAILED_RETRYABLE"
    FAILED_NEEDS_ATTENTION = "FAILED_NEEDS_ATTENTION"
    WITHDRAWN = "WITHDRAWN"
    PURGED = "PURGED"

class Tenant(Base):
    __tablename__ = "tenants"
    
    tenant_id = Column(String(64), primary_key=True)
    name = Column(String(255), nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)

class User(Base):
    __tablename__ = "users"
    
    user_id = Column(String(64), primary_key=True)
    tenant_id = Column(String(64), ForeignKey("tenants.tenant_id"), nullable=False, index=True)
    email = Column(String(255), nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    role = Column(Enum(UserRole, name="user_role"), default=UserRole.SURVEYOR, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)

    __table_args__ = (
        UniqueConstraint("tenant_id", "email", name="uq_tenant_email"),
    )

class Campaign(Base):
    __tablename__ = "campaigns"
    
    campaign_id = Column(String(64), primary_key=True)
    tenant_id = Column(String(64), ForeignKey("tenants.tenant_id"), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    target_area = Column(String(255), nullable=True)
    survey_template = Column(JSONType, nullable=True)
    taxonomy_version = Column(String(32), default="v1.0", nullable=False)
    custom_taxonomy = Column(JSONType, nullable=True)
    glossary = Column(JSONType, nullable=True)
    quotas = Column(JSONType, nullable=True)
    blackout_start = Column(DateTime(timezone=True), nullable=True)
    blackout_end = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)

class Survey(Base):
    __tablename__ = "surveys"
    
    survey_id = Column(String(64), primary_key=True) # Client-generated UUID (Idempotency key)
    tenant_id = Column(String(64), ForeignKey("tenants.tenant_id"), nullable=False, index=True)
    campaign_id = Column(String(64), ForeignKey("campaigns.campaign_id"), nullable=False, index=True)
    surveyor_id = Column(String(64), ForeignKey("users.user_id"), nullable=False, index=True)
    
    state = Column(Enum(SurveyState, name="survey_state"), default=SurveyState.DRAFT, nullable=False, index=True)
    booth_id = Column(String(64), nullable=True, index=True)
    ward_id = Column(String(64), nullable=True)
    demographics = Column(JSONType, nullable=True)
    device_id = Column(String(128), nullable=True)
    app_version = Column(String(32), nullable=True)
    
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    uploaded_at = Column(DateTime(timezone=True), nullable=True)
    processed_at = Column(DateTime(timezone=True), nullable=True)

class Consent(Base):
    __tablename__ = "consents"
    
    consent_id = Column(String(64), primary_key=True)
    tenant_id = Column(String(64), ForeignKey("tenants.tenant_id"), nullable=False, index=True)
    survey_id = Column(String(64), ForeignKey("surveys.survey_id"), nullable=False, unique=True, index=True)
    notice_version = Column(String(32), nullable=False)
    language = Column(String(16), nullable=False)
    method = Column(String(32), nullable=False) # 'tap' or 'verbal_yes'
    granted_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    withdrawn_at = Column(DateTime(timezone=True), nullable=True)

class AudioObject(Base):
    __tablename__ = "audio_objects"
    
    audio_id = Column(String(64), primary_key=True)
    tenant_id = Column(String(64), ForeignKey("tenants.tenant_id"), nullable=False, index=True)
    survey_id = Column(String(64), ForeignKey("surveys.survey_id"), nullable=False, unique=True, index=True)
    storage_path = Column(String(512), nullable=False)
    sha256_hash = Column(String(64), nullable=False) # Audio file SHA-256 integrity hash
    file_size_bytes = Column(Integer, nullable=False)
    duration_seconds = Column(Float, nullable=True)
    mime_type = Column(String(64), default="audio/wav", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

class EvidenceBundle(Base):
    __tablename__ = "evidence_bundles"
    
    bundle_id = Column(String(64), primary_key=True)
    tenant_id = Column(String(64), ForeignKey("tenants.tenant_id"), nullable=False, index=True)
    survey_id = Column(String(64), ForeignKey("surveys.survey_id"), nullable=False, unique=True, index=True)
    audio_sha256 = Column(String(64), nullable=False)
    gps_samples = Column(JSONType, nullable=False) # [{"lat": ..., "lng": ..., "accuracy_m": ..., "is_mock": bool, "timestamp": ...}]
    device_telemetry = Column(JSONType, nullable=True) # battery, storage, attestation
    session_events = Column(JSONType, nullable=True) # pauses, interruptions
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

class Transcript(Base):
    __tablename__ = "transcripts"
    
    transcript_id = Column(String(64), primary_key=True)
    tenant_id = Column(String(64), ForeignKey("tenants.tenant_id"), nullable=False, index=True)
    survey_id = Column(String(64), ForeignKey("surveys.survey_id"), nullable=False, unique=True, index=True)
    language = Column(String(16), nullable=False)
    original_text = Column(Text, nullable=False)
    translated_text = Column(Text, nullable=True)
    redacted_text = Column(Text, nullable=True)
    segments = Column(JSONType, nullable=False) # list of [{"start_ms": int, "end_ms": int, "text": str, "speaker": str}]
    model_name = Column(String(64), nullable=False)
    model_version = Column(String(32), nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

class Classification(Base):
    __tablename__ = "classifications"
    
    classification_id = Column(String(64), primary_key=True)
    tenant_id = Column(String(64), ForeignKey("tenants.tenant_id"), nullable=False, index=True)
    survey_id = Column(String(64), ForeignKey("surveys.survey_id"), nullable=False, index=True)
    relevance = Column(String(32), nullable=False) # 'relevant', 'off_topic', 'uncertain'
    sentiment = Column(String(32), nullable=False) # 'positive', 'neutral', 'negative'
    topic = Column(String(128), nullable=False)
    evidence_text = Column(Text, nullable=False)
    start_ms = Column(Integer, nullable=False)
    end_ms = Column(Integer, nullable=False)
    confidence = Column(Float, nullable=False)
    model_version = Column(String(64), nullable=False)
    prompt_version = Column(String(32), nullable=False)
    review_status = Column(String(32), default="pending", nullable=False) # 'pending', 'approved', 'corrected', 'rejected'
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

class FraudSignal(Base):
    __tablename__ = "fraud_signals"
    
    signal_id = Column(String(64), primary_key=True)
    tenant_id = Column(String(64), ForeignKey("tenants.tenant_id"), nullable=False, index=True)
    survey_id = Column(String(64), ForeignKey("surveys.survey_id"), nullable=False, index=True)
    signal_type = Column(String(64), nullable=False) # 'gps_accuracy', 'mock_location', 'duplicate_audio', etc.
    value = Column(Float, nullable=False)
    weight = Column(Float, nullable=False)
    reason = Column(Text, nullable=True)
    computed_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

class FraudScore(Base):
    __tablename__ = "fraud_scores"
    
    score_id = Column(String(64), primary_key=True)
    tenant_id = Column(String(64), ForeignKey("tenants.tenant_id"), nullable=False, index=True)
    survey_id = Column(String(64), ForeignKey("surveys.survey_id"), nullable=False, unique=True, index=True)
    level = Column(String(16), nullable=False) # 'low', 'medium', 'high'
    reasons = Column(JSONType, nullable=False) # list of reason strings
    calibration_version = Column(String(32), default="v1.0", nullable=False)
    computed_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

class ReviewEvent(Base):
    __tablename__ = "review_events"
    
    event_id = Column(String(64), primary_key=True)
    tenant_id = Column(String(64), ForeignKey("tenants.tenant_id"), nullable=False, index=True)
    survey_id = Column(String(64), ForeignKey("surveys.survey_id"), nullable=False, index=True)
    reviewer_id = Column(String(64), ForeignKey("users.user_id"), nullable=False, index=True)
    field_changed = Column(String(128), nullable=False)
    old_value = Column(Text, nullable=True)
    new_value = Column(Text, nullable=False)
    reason = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

class AccessLog(Base):
    __tablename__ = "access_logs"
    
    log_id = Column(String(64), primary_key=True)
    tenant_id = Column(String(64), ForeignKey("tenants.tenant_id"), nullable=False, index=True)
    user_id = Column(String(64), ForeignKey("users.user_id"), nullable=False, index=True)
    resource_type = Column(String(64), nullable=False) # 'audio', 'transcript', 'export', 'survey'
    resource_id = Column(String(64), nullable=False)
    action = Column(String(64), nullable=False) # 'listen', 'export', 'view', 'correct', 'withdraw'
    reason = Column(String(255), nullable=True)
    ip_address = Column(String(64), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

class RetentionPolicy(Base):
    __tablename__ = "retention_policies"
    
    policy_id = Column(String(64), primary_key=True)
    tenant_id = Column(String(64), ForeignKey("tenants.tenant_id"), nullable=False, unique=True, index=True)
    campaign_id = Column(String(64), nullable=True)
    audio_days = Column(Integer, default=30, nullable=False)
    transcript_days = Column(Integer, default=180, nullable=False)
    auto_delete_enabled = Column(Boolean, default=True, nullable=False)
    last_run_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

class VerificationCallback(Base):
    __tablename__ = "verification_callbacks"
    
    callback_id = Column(String(64), primary_key=True)
    tenant_id = Column(String(64), ForeignKey("tenants.tenant_id"), nullable=False, index=True)
    survey_id = Column(String(64), ForeignKey("surveys.survey_id"), nullable=False, index=True)
    assigned_supervisor_id = Column(String(64), ForeignKey("users.user_id"), nullable=True, index=True)
    contact_phone = Column(String(32), nullable=True)
    status = Column(String(32), default="pending", nullable=False) # 'pending', 'confirmed', 'disputed_ghost', 'wrong_person', 'unreachable'
    outcome_notes = Column(Text, nullable=True)
    sampling_reason = Column(String(64), nullable=False) # 'random_sample', 'high_fraud_oversample', 'supervisor_flag'
    completed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

