export type UserRole = 'analyst' | 'supervisor' | 'admin' | 'surveyor';

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user_id: string;
  tenant_id: string;
  role: UserRole;
  full_name: string;
}

export interface PagedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface PaginationParams {
  page?: number;
  page_size?: number;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
}

export interface AccuracyMetrics {
  transcription: {
    benchmark_wer: {
      english: number;
      hindi: number;
      marathi: number;
      mixed_indic: number;
    };
    evaluated_test_wer: number;
    supported_languages: string[];
  };
  classification: {
    overall_precision: number;
    overall_recall: number;
    f1_score: number;
    total_evaluations: number;
    human_corrections: number;
    correction_rate_percent: number;
  };
  latency_percentiles_ms: {
    p50: number;
    p90: number;
    p95: number;
    p99: number;
  };
}

export interface BoothStat {
  target_quota: number;
  achieved_surveys: number;
  achievement_percent: number;
  weight: number;
}

export interface SamplingAnalysis {
  campaign_id: string;
  total_surveys: number;
  target_total: number;
  margin_of_error_percent: number;
  booth_stats: Record<string, BoothStat>;
  warnings: string[];
}

export type ReviewStatus = 'needs_review' | 'verified' | 'disputed' | 'pending';
export type FraudLevel = 'low' | 'medium' | 'high';

export interface ReviewQueueItem {
  classification_id: string;
  survey_id: string;
  tenant_id: string;
  relevance: string;
  sentiment: string;
  topic: string;
  evidence_text: string;
  start_ms: number;
  end_ms: number;
  confidence: number;
  review_status: ReviewStatus;
  surveyor_id?: string;
  fraud_level?: FraudLevel;
}

export interface VerificationCallback {
  callback_id: string;
  survey_id: string;
  status: 'pending' | 'confirmed' | 'disputed_ghost' | 'wrong_person' | 'unreachable';
  sampling_reason: string;
  outcome_notes?: string;
  completed_at?: string;
  phone_masked?: string;
  attempts_count?: number;
}

export interface TaxonomyResponse {
  campaign_id: string;
  taxonomy_version: string;
  categories: string[];
  updated_at?: string;
}

export interface GlossaryResponse {
  campaign_id: string;
  glossary: Record<string, string>;
  updated_at?: string;
}

export interface BlackoutStatus {
  campaign_id: string;
  is_active: boolean;
  blackout_start: string | null;
  blackout_end: string | null;
  statutory_reference: string;
  set_by_user_id?: string;
}

export interface CampaignSummary {
  campaign_id: string;
  name: string;
  tenant_id: string;
  is_active: boolean;
  total_surveys: number;
  target_quota: number;
  created_at: string;
}

export interface TranscriptTurn {
  turn_id: string;
  speaker: 'surveyor' | 'respondent';
  start_ms: number;
  end_ms: number;
  original_text: string;
  translation?: string;
  confidence?: number;
}

export interface SurveyListItem {
  survey_id: string;
  campaign_id: string;
  surveyor_id: string;
  surveyor_name: string;
  booth_id: string;
  created_at: string;
  duration_seconds: number;
  language: string;
  topics: string[];
  sentiment: string;
  relevance: string;
  confidence: number;
  fraud_risk: FraudLevel;
  review_status: ReviewStatus;
  has_consent: boolean;
}

export interface SurveyDetail extends SurveyListItem {
  audio: {
    stream_url: string;
    sha256_hash: string;
    duration_seconds: number;
    format: string;
  };
  telemetry: {
    latitude: number;
    longitude: number;
    accuracy_radius_meters: number;
    is_mock_location: boolean;
    device_model: string;
    app_version: string;
  };
  consent: {
    consent_id: string;
    given_at: string;
    language: string;
    notice_version: string;
    has_recontact_consent: boolean;
    status: 'active' | 'withdrawn';
  };
  transcript_turns: TranscriptTurn[];
  fraud_reasons: string[];
  review_history: {
    reviewer_name: string;
    action: string;
    reason: string;
    timestamp: string;
  }[];
}

export interface AuditLogItem {
  log_id: string;
  actor_id: string;
  actor_name: string;
  action: string;
  target_entity: string;
  target_id: string;
  details: Record<string, any>;
  ip_address?: string;
  created_at: string;
}

export interface FraudAnomalyCluster {
  cluster_id: string;
  reason: string;
  surveys: {
    survey_id: string;
    surveyor_name: string;
    created_at: string;
    audio_fingerprint_match: number;
    audio_src: string;
  }[];
}

export interface ConfusionMatrixData {
  labels: string[];
  matrix: number[][]; // rows: true, cols: predicted
}

export interface ConsentStats {
  total_approached: number;
  consented_count: number;
  refused_count: number;
  recontact_consented_count: number;
  consent_rate_percent: number;
  active_withdrawals_count: number;
  purged_count: number;
}

export interface WithdrawalRequest {
  withdrawal_id: string;
  survey_id: string;
  requested_at: string;
  status: 'pending_purge' | 'purged';
  purge_hash?: string;
  completed_at?: string;
}

export interface SurveyorRosterItem {
  surveyor_id: string;
  full_name: string;
  email: string;
  status: 'active' | 'suspended' | 'flagged';
  assigned_booths: string[];
  total_surveys: number;
  anomaly_flags: number;
  last_active: string;
  device_info: string;
}

export interface PipelineHealthData {
  queue_depth: number;
  stages: {
    audio_upload: { active: number; failed_last_hour: number };
    transcription: { active: number; avg_duration_sec: number };
    classification: { active: number; avg_duration_sec: number };
    fraud_eval: { active: number; avg_duration_sec: number };
  };
  cost_tracking_usd: {
    transcription_whisper: number;
    classification_llm: number;
    total_month: number;
  };
  provider_errors_24h: { provider: string; count: number; error_type: string }[];
}

export interface UserSessionItem {
  session_id: string;
  device_info: string;
  ip_address: string;
  created_at: string;
  is_current: boolean;
}
