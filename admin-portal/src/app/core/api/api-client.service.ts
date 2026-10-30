import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, throwError, retry, timer } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { mapHttpError, AppApiError } from './api-error';
import {
  AccuracyMetrics,
  SamplingAnalysis,
  ReviewQueueItem,
  VerificationCallback,
  TaxonomyResponse,
  GlossaryResponse,
  BlackoutStatus,
  PagedResponse,
  SurveyListItem,
  SurveyDetail,
  AuditLogItem,
  FraudAnomalyCluster,
  ConfusionMatrixData,
  ConsentStats,
  WithdrawalRequest,
  SurveyorRosterItem,
  PipelineHealthData,
  CampaignSummary,
  UserSessionItem
} from './api.models';

@Injectable({
  providedIn: 'root'
})
export class ApiClientService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  // F13: Accuracy Metrics & Benchmarks
  getAccuracyMetrics(): Observable<AccuracyMetrics> {
    return this.get<AccuracyMetrics>(`${this.baseUrl}/methodology/accuracy-metrics`);
  }

  // F16: Sampling Quotas & Weighting Analysis
  getSamplingAnalysis(campaignId: string = 'camp-alpha-1'): Observable<SamplingAnalysis> {
    return this.get<SamplingAnalysis>(`${this.baseUrl}/methodology/campaigns/${campaignId}/sampling-analysis`);
  }

  // F7: Supervisor Review Queue
  getReviewQueue(): Observable<ReviewQueueItem[]> {
    return this.get<ReviewQueueItem[]>(`${this.baseUrl}/oversight/review-queue`);
  }

  submitCorrection(
    classificationId: string,
    field: string,
    newValue: string,
    reason: string
  ): Observable<{ status: string; classification_id: string }> {
    return this.post<{ status: string; classification_id: string }>(
      `${this.baseUrl}/oversight/review/${classificationId}/correct`,
      {
        field_changed: field,
        old_value: '',
        new_value: newValue,
        reason
      }
    );
  }

  // F10: Verification Callbacks
  getCallbacks(): Observable<VerificationCallback[]> {
    return this.get<VerificationCallback[]>(`${this.baseUrl}/integrity/callbacks`);
  }

  generateCallbackSample(campaignId: string = 'camp-alpha-1', samplePercentage: number = 1.0): Observable<{ generated: number }> {
    return this.post<{ generated: number }>(`${this.baseUrl}/integrity/callbacks/sample`, {
      campaign_id: campaignId,
      sample_percentage: samplePercentage
    });
  }

  logCallbackOutcome(callbackId: string, status: string, notes: string): Observable<{ status: string }> {
    return this.post<{ status: string }>(`${this.baseUrl}/integrity/callbacks/${callbackId}/outcome`, {
      status,
      notes
    });
  }

  // F15: Issue Taxonomy
  getTaxonomy(campaignId: string = 'camp-alpha-1'): Observable<TaxonomyResponse> {
    return this.get<TaxonomyResponse>(`${this.baseUrl}/methodology/campaigns/${campaignId}/taxonomy`);
  }

  updateTaxonomy(campaignId: string, version: string, categories: string[]): Observable<TaxonomyResponse> {
    return this.post<TaxonomyResponse>(`${this.baseUrl}/methodology/campaigns/${campaignId}/taxonomy`, {
      taxonomy_version: version,
      categories
    });
  }

  // F14: Vernacular Glossary
  getGlossary(campaignId: string = 'camp-alpha-1'): Observable<GlossaryResponse> {
    return this.get<GlossaryResponse>(`${this.baseUrl}/methodology/campaigns/${campaignId}/glossary`);
  }

  updateGlossary(campaignId: string, terms: Record<string, string>): Observable<GlossaryResponse> {
    return this.post<GlossaryResponse>(`${this.baseUrl}/methodology/campaigns/${campaignId}/glossary`, {
      terms
    });
  }

  // F17: Election Silent Period Blackout
  getBlackoutStatus(campaignId: string = 'camp-alpha-1'): Observable<BlackoutStatus> {
    return this.get<BlackoutStatus>(`${this.baseUrl}/methodology/campaigns/${campaignId}/blackout`);
  }

  setBlackout(campaignId: string, startIso: string | null, endIso: string | null): Observable<{ status: string }> {
    return this.post<{ status: string }>(`${this.baseUrl}/methodology/campaigns/${campaignId}/blackout`, {
      blackout_start: startIso,
      blackout_end: endIso
    });
  }

  // F18: Multi-Format Verified Exports
  exportData(campaignId: string = 'camp-alpha-1', format: string = 'csv'): Observable<{ body: string; sha256: string | null }> {
    return new Observable(observer => {
      this.http.get(`${this.baseUrl}/methodology/campaigns/${campaignId}/export?format=${format}`, {
        observe: 'response',
        responseType: 'text'
      }).pipe(
        catchError(err => throwError(() => mapHttpError(err)))
      ).subscribe({
        next: res => {
          observer.next({
            body: res.body || '',
            sha256: res.headers.get('X-Export-SHA256')
          });
          observer.complete();
        },
        error: err => observer.error(err)
      });
    });
  }

  // Survey Explorer (Module 1)
  getSurveys(
    campaignId: string = 'camp-alpha-1',
    page: number = 1,
    pageSize: number = 25,
    filter?: { booth?: string; risk?: string; status?: string; language?: string }
  ): Observable<PagedResponse<SurveyListItem>> {
    let params = new HttpParams()
      .set('campaign_id', campaignId)
      .set('page', page.toString())
      .set('page_size', pageSize.toString());

    if (filter?.booth) params = params.set('booth_id', filter.booth);
    if (filter?.risk) params = params.set('risk_level', filter.risk);
    if (filter?.status) params = params.set('review_status', filter.status);
    if (filter?.language) params = params.set('language', filter.language);

    return this.get<PagedResponse<SurveyListItem>>(`${this.baseUrl}/surveys`, params);
  }

  getSurveyDetail(surveyId: string): Observable<SurveyDetail> {
    return this.get<SurveyDetail>(`${this.baseUrl}/surveys/${surveyId}/detail`);
  }

  // Fraud & Integrity Center (Module 2)
  getFraudAnomalyClusters(campaignId: string = 'camp-alpha-1'): Observable<FraudAnomalyCluster[]> {
    return this.get<FraudAnomalyCluster[]>(`${this.baseUrl}/integrity/fraud-clusters`, new HttpParams().set('campaign_id', campaignId));
  }

  // Quality & Model Evaluation (Module 3)
  getConfusionMatrix(): Observable<ConfusionMatrixData> {
    return this.get<ConfusionMatrixData>(`${this.baseUrl}/methodology/confusion-matrix`);
  }

  // Consent & Privacy Center (Module 5)
  getConsentStats(campaignId: string = 'camp-alpha-1'): Observable<ConsentStats> {
    return this.get<ConsentStats>(`${this.baseUrl}/consent/stats`, new HttpParams().set('campaign_id', campaignId));
  }

  getWithdrawals(campaignId: string = 'camp-alpha-1'): Observable<WithdrawalRequest[]> {
    return this.get<WithdrawalRequest[]>(`${this.baseUrl}/consent/withdrawals`, new HttpParams().set('campaign_id', campaignId));
  }

  executePurge(withdrawalId: string): Observable<{ status: string; purge_hash: string }> {
    return this.post<{ status: string; purge_hash: string }>(`${this.baseUrl}/consent/withdrawals/${withdrawalId}/purge`, {});
  }

  // Immutable Audit Log (Module 6)
  getAuditLogs(page: number = 1, pageSize: number = 25, action?: string): Observable<PagedResponse<AuditLogItem>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('page_size', pageSize.toString());
    if (action) params = params.set('action', action);
    return this.get<PagedResponse<AuditLogItem>>(`${this.baseUrl}/oversight/audit-logs`, params);
  }

  // Campaigns & Area Management (Module 7)
  getCampaigns(): Observable<CampaignSummary[]> {
    return this.get<CampaignSummary[]>(`${this.baseUrl}/campaigns`);
  }

  createCampaign(name: string, targetQuota: number): Observable<CampaignSummary> {
    return this.post<CampaignSummary>(`${this.baseUrl}/campaigns`, {
      name,
      target_quota: targetQuota
    });
  }

  // Surveyor Team Management (Module 8)
  getSurveyors(campaignId: string = 'camp-alpha-1'): Observable<SurveyorRosterItem[]> {
    return this.get<SurveyorRosterItem[]>(`${this.baseUrl}/surveyors`, new HttpParams().set('campaign_id', campaignId));
  }

  // System Health & Pipeline Observability (Module 9)
  getPipelineHealth(): Observable<PipelineHealthData> {
    return this.get<PipelineHealthData>(`${this.baseUrl}/health/pipeline`);
  }

  // Settings & Sessions (Module 10)
  getUserSessions(): Observable<UserSessionItem[]> {
    return this.get<UserSessionItem[]>(`${this.baseUrl}/auth/sessions`);
  }

  terminateSession(sessionId: string): Observable<{ status: string }> {
    return this.post<{ status: string }>(`${this.baseUrl}/auth/sessions/${sessionId}/terminate`, {});
  }

  // HTTP helper utilities
  private get<T>(url: string, params?: HttpParams): Observable<T> {
    return this.http.get<T>(url, { params }).pipe(
      this.applyTransientRetry(),
      catchError(err => throwError(() => mapHttpError(err)))
    );
  }

  private post<T>(url: string, body: any): Observable<T> {
    return this.http.post<T>(url, body).pipe(
      catchError(err => throwError(() => mapHttpError(err)))
    );
  }

  private applyTransientRetry<T>() {
    return retry<T>({
      count: 2,
      delay: (error, retryCount) => {
        if (error.status === 0 || error.status === 503) {
          return timer(retryCount * 500);
        }
        return throwError(() => error);
      }
    });
  }
}
