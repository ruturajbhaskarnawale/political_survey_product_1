from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from app.models.entities import UserRole, SurveyState

# Auth Schemas
class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in_minutes: int
    role: UserRole
    tenant_id: str
    user_id: str

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class RefreshTokenRequest(BaseModel):
    refresh_token: str

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    role: UserRole = UserRole.SURVEYOR

class UserResponse(BaseModel):
    user_id: str
    tenant_id: str
    email: str
    full_name: str
    role: UserRole
    is_active: bool

# Tenant Schemas
class TenantCreate(BaseModel):
    tenant_id: str
    name: str

class TenantResponse(BaseModel):
    tenant_id: str
    name: str
    created_at: datetime
    is_active: bool

# Campaign Schemas
class CampaignCreate(BaseModel):
    campaign_id: str
    name: str
    target_area: Optional[str] = None
    survey_template: Optional[Dict[str, Any]] = None

class CampaignResponse(BaseModel):
    campaign_id: str
    tenant_id: str
    name: str
    target_area: Optional[str]
    survey_template: Optional[Dict[str, Any]]
    taxonomy_version: str
    is_active: bool

# Consent Schemas
class ConsentCreate(BaseModel):
    consent_id: str
    notice_version: str
    language: str
    method: str = Field(..., description="'tap' or 'verbal_yes'")
    granted_at: Optional[datetime] = None

class ConsentResponse(BaseModel):
    consent_id: str
    tenant_id: str
    survey_id: str
    notice_version: str
    language: str
    method: str
    granted_at: datetime
    withdrawn_at: Optional[datetime]

# Survey & Evidence Schemas
class GPSSample(BaseModel):
    lat: float
    lng: float
    accuracy_m: float
    is_mock: bool = False
    timestamp: datetime

class EvidenceBundleCreate(BaseModel):
    audio_sha256: str
    gps_samples: List[GPSSample]
    device_telemetry: Optional[Dict[str, Any]] = None
    session_events: Optional[List[Dict[str, Any]]] = None

class SurveyCreate(BaseModel):
    survey_id: str = Field(..., description="Client-generated idempotency UUID")
    campaign_id: str
    device_id: Optional[str] = None
    app_version: Optional[str] = None
    consent: ConsentCreate
    evidence: EvidenceBundleCreate

class SurveyResponse(BaseModel):
    survey_id: str
    tenant_id: str
    campaign_id: str
    surveyor_id: str
    state: SurveyState
    created_at: datetime
    uploaded_at: Optional[datetime]
    processed_at: Optional[datetime]

# Audio Upload
class AudioUploadReceipt(BaseModel):
    survey_id: str
    tenant_id: str
    sha256_hash: str
    file_size_bytes: int
    duration_seconds: Optional[float]
    uploaded_at: datetime
    status: str

# Review & Corrections
class ReviewCorrectionCreate(BaseModel):
    field_changed: str
    old_value: Optional[str]
    new_value: str
    reason: str

# Withdrawal Request
class WithdrawalRequest(BaseModel):
    reason: Optional[str] = "Respondent exercised right to withdraw consent"

