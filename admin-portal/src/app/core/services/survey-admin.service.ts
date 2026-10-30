import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '../api/api-client.service';
import {
  AccuracyMetrics,
  SamplingAnalysis,
  ReviewQueueItem,
  VerificationCallback,
  TaxonomyResponse,
  GlossaryResponse,
  BlackoutStatus
} from '../api/api.models';

@Injectable({
  providedIn: 'root'
})
export class SurveyAdminService {
  private readonly client = inject(ApiClientService);

  // F13: Accuracy Metrics
  getAccuracyMetrics(): Observable<AccuracyMetrics> {
    return this.client.getAccuracyMetrics();
  }

  // F16: Sampling Quotas & Weighting
  getSamplingAnalysis(campaignId: string = 'camp-alpha-1'): Observable<SamplingAnalysis> {
    return this.client.getSamplingAnalysis(campaignId);
  }

  // F7: Supervisor Review Queue
  getReviewQueue(): Observable<ReviewQueueItem[]> {
    return this.client.getReviewQueue();
  }

  // F7: Submit Human Review Correction
  submitCorrection(classificationId: string, field: string, newValue: string, reason: string): Observable<any> {
    return this.client.submitCorrection(classificationId, field, newValue, reason);
  }

  // F10: Verification Callbacks
  getCallbacks(): Observable<VerificationCallback[]> {
    return this.client.getCallbacks();
  }

  generateCallbackSample(campaignId: string = 'camp-alpha-1'): Observable<any> {
    return this.client.generateCallbackSample(campaignId);
  }

  logCallbackOutcome(callbackId: string, status: string, notes: string): Observable<any> {
    return this.client.logCallbackOutcome(callbackId, status, notes);
  }

  // F15: Issue Taxonomy
  getTaxonomy(campaignId: string = 'camp-alpha-1'): Observable<TaxonomyResponse> {
    return this.client.getTaxonomy(campaignId);
  }

  updateTaxonomy(campaignId: string, version: string, categories: string[]): Observable<TaxonomyResponse> {
    return this.client.updateTaxonomy(campaignId, version, categories);
  }

  // F14: Vernacular Glossary
  getGlossary(campaignId: string = 'camp-alpha-1'): Observable<GlossaryResponse> {
    return this.client.getGlossary(campaignId);
  }

  updateGlossary(campaignId: string, terms: Record<string, string>): Observable<GlossaryResponse> {
    return this.client.updateGlossary(campaignId, terms);
  }

  // F17: Election Silent Period Blackout
  getBlackoutStatus(campaignId: string = 'camp-alpha-1'): Observable<BlackoutStatus> {
    return this.client.getBlackoutStatus(campaignId);
  }

  setBlackout(campaignId: string, startIso: string | null, endIso: string | null): Observable<any> {
    return this.client.setBlackout(campaignId, startIso, endIso);
  }

  // F18: Multi-Format Verified Exports
  exportData(campaignId: string = 'camp-alpha-1', format: string = 'csv'): Observable<{ body: string; sha256: string | null }> {
    return this.client.exportData(campaignId, format);
  }
}
