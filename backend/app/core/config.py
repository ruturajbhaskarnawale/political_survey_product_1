import os
from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    ENVIRONMENT: str = "development"
    LOG_LEVEL: str = "INFO"
    
    # Database (PostgreSQL via asyncpg default; overridable via .env)
    DATABASE_URL: str = "postgresql+asyncpg://survey_admin:dev_secret_pw_change_me@localhost:5432/field_survey_db"
    
    # JWT & Auth
    JWT_SECRET_KEY: str = "dev_insecure_secret_key_must_be_changed_in_prod_64_bytes_len_12345678"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    
    # Storage Backend ('local' or 's3')
    STORAGE_BACKEND: str = "local"
    LOCAL_STORAGE_DIR: str = "./storage_data"
    S3_ENDPOINT_URL: Optional[str] = "http://localhost:9000"
    S3_ACCESS_KEY: Optional[str] = "minio_admin"
    S3_SECRET_KEY: Optional[str] = "minio_dev_password_change_me"
    S3_BUCKET_NAME: str = "field-survey-audio"
    S3_REGION: str = "ap-south-1"
    
    # AI Services (Server-Side Only)
    AI_PROVIDER: str = "nvidia"  # 'nvidia' or 'openai'
    NVIDIA_API_KEY: Optional[str] = None
    NVIDIA_BASE_URL: str = "https://integrate.api.nvidia.com/v1"
    OPENAI_API_KEY: Optional[str] = None
    OPENAI_BASE_URL: Optional[str] = None
    WHISPER_MODEL: str = "whisper-1"
    CLASSIFIER_MODEL: str = "meta/llama-3.2-11b-vision-instruct"
    FALLBACK_MODELS: str = "nvidia/nemotron-3.5-bolt-e4b,nvidia/llama-3.1-nemotron-70b-instruct"
    
    # DPDP & Governance
    DPDP_DPO_NAME: str = "Data Protection Officer"
    DPDP_DPO_EMAIL: str = "dpo@fieldsurvey.internal"
    RETENTION_AUDIO_DAYS: int = 30
    RETENTION_TRANSCRIPT_DAYS: int = 180
    
    # Audio Upload Limits
    MAX_AUDIO_BYTES: int = 25 * 1024 * 1024  # 25MB limit per OpenAI whisper single request
    MAX_AUDIO_DURATION_SECONDS: int = 600    # 10 minutes maximum duration
    
    model_config = {
        "env_file": ".env",
        "extra": "ignore"
    }

settings = Settings()
