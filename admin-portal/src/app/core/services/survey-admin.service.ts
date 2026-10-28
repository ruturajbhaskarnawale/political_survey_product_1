import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AccuracyMetrics, SamplingAnalysis, ReviewQueueItem, VerificationCallback } from '../models/models';

@Injectable({
  providedIn: 'root'
})
export class SurveyAdminService {
  private apiUrl = 'http://127.0.0.1:8000/api/v1';

  constructor(private http: HttpClient) {}

  // F13: Accuracy Metrics
  getAccuracyMetrics(): Observable<AccuracyMetrics> {
    return this.http.get<AccuracyMetrics>(`${this.apiUrl}/methodology/accuracy-metrics`);
  }

  // F16: Sampling Quotas & Weighting
  getSamplingAnalysis(campaignId: string = 'camp-alpha-1'): Observable<SamplingAnalysis> {
    return this.http.get<SamplingAnalysis>(`${this.apiUrl}/methodology/campaigns/${campaignId}/sampling-analysis`);
  }

  // F7: Supervisor Review Queue
  getReviewQueue(): Observable<ReviewQueueItem[]> {
    return this.http.get<ReviewQueueItem[]>(`${this.apiUrl}/oversight/review-queue`);
  }

  // F7: Submit Human Review Correction with Reason
  submitCorrection(classificationId: string, field: string, newValue: string, reason: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/oversight/review/${classificationId}/correct`, {
      field_changed: field,
      old_value: '',
      new_value: newValue,
      reason: reason
    });
  }

  // F10: Verification Callbacks
  getCallbacks(): Observable<VerificationCallback[]> {
    return this.http.get<VerificationCallback[]>(`${this.apiUrl}/integrity/callbacks`);
  }

  generateCallbackSample(campaignId: string = 'camp-alpha-1'): Observable<any> {
    return this.http.post(`${this.apiUrl}/integrity/callbacks/sample`, {
      campaign_id: campaignId,
      sample_percentage: 1.0
    });
  }

  logCallbackOutcome(callbackId: string, status: string, notes: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/integrity/callbacks/${callbackId}/outcome`, {
      status,
      notes
    });
  }

  // F15: Issue Taxonomy
  getTaxonomy(campaignId: string = 'camp-alpha-1'): Observable<any> {
    return this.http.get(`${this.apiUrl}/methodology/campaigns/${campaignId}/taxonomy`);
  }

  updateTaxonomy(campaignId: string, version: string, categories: string[]): Observable<any> {
    return this.http.post(`${this.apiUrl}/methodology/campaigns/${campaignId}/taxonomy`, {
      taxonomy_version: version,
      categories
    });
  }

  // F14: Vernacular Glossary
  getGlossary(campaignId: string = 'camp-alpha-1'): Observable<any> {
    return this.http.get(`${this.apiUrl}/methodology/campaigns/${campaignId}/glossary`);
  }

  updateGlossary(campaignId: string, terms: Record<string, string>): Observable<any> {
    return this.http.post(`${this.apiUrl}/methodology/campaigns/${campaignId}/glossary`, {
      terms
    });
  }

  // F17: Election Silent Period Blackout
  setBlackout(campaignId: string, startIso: string | null, endIso: string | null): Observable<any> {
    return this.http.post(`${this.apiUrl}/methodology/campaigns/${campaignId}/blackout`, {
      blackout_start: startIso,
      blackout_end: endIso
    });
  }

  // F18: Multi-Format Verified Exports
  exportData(campaignId: string = 'camp-alpha-1', format: string = 'csv'): Observable<any> {
    return this.http.get(`${this.apiUrl}/methodology/campaigns/${campaignId}/export?format=${format}`, {
      observe: 'response',
      responseType: 'text'
    });
  }
}

