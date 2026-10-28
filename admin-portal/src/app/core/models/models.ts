export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user_id: string;
  tenant_id: string;
  role: 'surveyor' | 'supervisor' | 'analyst' | 'admin';
  full_name: string;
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
  review_status: string;
  surveyor_id?: string;
  fraud_level?: 'low' | 'medium' | 'high';
}

export interface FraudScore {
  survey_id: string;
  level: 'low' | 'medium' | 'high';
  reasons: string[];
  calibration_version: string;
  computed_at: string;
}

export interface VerificationCallback {
  callback_id: string;
  survey_id: string;
  status: 'pending' | 'confirmed' | 'disputed_ghost' | 'wrong_person' | 'unreachable';
  sampling_reason: string;
  outcome_notes?: string;
  completed_at?: string;
}

