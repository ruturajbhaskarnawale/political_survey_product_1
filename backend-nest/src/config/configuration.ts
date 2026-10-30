export interface AppConfig {
  ENVIRONMENT: string;
  LOG_LEVEL: string;
  DATABASE_URL: string;
  JWT_SECRET_KEY: string;
  JWT_ALGORITHM: string;
  ACCESS_TOKEN_EXPIRE_MINUTES: number;
  REFRESH_TOKEN_EXPIRE_DAYS: number;
  STORAGE_BACKEND: 'local' | 's3';
  LOCAL_STORAGE_DIR: string;
  S3_ENDPOINT_URL?: string;
  S3_ACCESS_KEY?: string;
  S3_SECRET_KEY?: string;
  S3_BUCKET_NAME: string;
  S3_REGION: string;
  AI_PROVIDER: string;
  NVIDIA_API_KEY?: string;
  NVIDIA_BASE_URL: string;
  OPENAI_API_KEY?: string;
  WHISPER_MODEL: string;
  CLASSIFIER_MODEL: string;
  FALLBACK_MODELS: string;
  PORT: number;
  DPDP_DPO_NAME: string;
  DPDP_DPO_EMAIL: string;
  RETENTION_AUDIO_DAYS: number;
  RETENTION_TRANSCRIPT_DAYS: number;
  MAX_AUDIO_BYTES: number;
  MAX_AUDIO_DURATION_SECONDS: number;
}

export default (): AppConfig => ({
  ENVIRONMENT: process.env.ENVIRONMENT || 'development',
  LOG_LEVEL: process.env.LOG_LEVEL || 'INFO',
  DATABASE_URL:
    process.env.DATABASE_URL ||
    'postgresql://survey_admin:dev_secret_pw_change_me@localhost:5432/field_survey_db',
  JWT_SECRET_KEY:
    process.env.JWT_SECRET_KEY ||
    'dev_insecure_secret_key_must_be_changed_in_prod_64_bytes_len_12345678',
  JWT_ALGORITHM: process.env.JWT_ALGORITHM || 'HS256',
  ACCESS_TOKEN_EXPIRE_MINUTES: parseInt(
    process.env.ACCESS_TOKEN_EXPIRE_MINUTES || '30',
    10,
  ),
  REFRESH_TOKEN_EXPIRE_DAYS: parseInt(
    process.env.REFRESH_TOKEN_EXPIRE_DAYS || '7',
    10,
  ),
  STORAGE_BACKEND: (process.env.STORAGE_BACKEND as any) || 'local',
  LOCAL_STORAGE_DIR: process.env.LOCAL_STORAGE_DIR || './storage_data',
  S3_ENDPOINT_URL: process.env.S3_ENDPOINT_URL || 'http://localhost:9000',
  S3_ACCESS_KEY: process.env.S3_ACCESS_KEY || 'minio_admin',
  S3_SECRET_KEY: process.env.S3_SECRET_KEY || 'minio_dev_password_change_me',
  S3_BUCKET_NAME: process.env.S3_BUCKET_NAME || 'field-survey-audio',
  S3_REGION: process.env.S3_REGION || 'ap-south-1',
  AI_PROVIDER: process.env.AI_PROVIDER || 'nvidia',
  NVIDIA_API_KEY: process.env.NVIDIA_API_KEY,
  NVIDIA_BASE_URL: process.env.NVIDIA_BASE_URL || 'https://integrate.api.nvidia.com/v1',
  OPENAI_API_KEY: process.env.OPENAI_API_KEY,
  WHISPER_MODEL: process.env.WHISPER_MODEL || 'whisper-1',
  CLASSIFIER_MODEL: process.env.CLASSIFIER_MODEL || 'meta/llama-3.2-11b-vision-instruct',
  FALLBACK_MODELS:
    process.env.FALLBACK_MODELS ||
    'nvidia/nemotron-3.5-bolt-e4b,nvidia/llama-3.1-nemotron-70b-instruct',
  PORT: parseInt(process.env.PORT || '8000', 10),
  DPDP_DPO_NAME: process.env.DPDP_DPO_NAME || 'Data Protection Officer',
  DPDP_DPO_EMAIL: process.env.DPDP_DPO_EMAIL || 'dpo@fieldsurvey.internal',
  RETENTION_AUDIO_DAYS: parseInt(
    process.env.RETENTION_AUDIO_DAYS || '30',
    10,
  ),
  RETENTION_TRANSCRIPT_DAYS: parseInt(
    process.env.RETENTION_TRANSCRIPT_DAYS || '180',
    10,
  ),
  MAX_AUDIO_BYTES: 25 * 1024 * 1024,
  MAX_AUDIO_DURATION_SECONDS: 600,
});

