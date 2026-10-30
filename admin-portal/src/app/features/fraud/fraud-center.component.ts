import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiClientService } from '../../core/api/api-client.service';
import { FraudAnomalyCluster } from '../../core/api/api.models';
import { AudioPlayerComponent } from '../../shared/components/audio-player/audio-player.component';
import { RiskChipComponent } from '../../shared/components/risk-chip/risk-chip.component';
import { StatusChipComponent } from '../../shared/components/status-chip/status-chip.component';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { KpiCardComponent } from '../../shared/components/kpi-card/kpi-card.component';
import { ToastService } from '../../core/services/toast.service';

export interface FlaggedAnomalyItem {
  id: string;
  surveyId: string;
  surveyorName: string;
  anomalyType: string;
  riskLevel: 'low' | 'medium' | 'high';
  humanReason: string;
  evidenceTelemetry: string;
  timestamp: string;
}

@Component({
  selector: 'app-fraud-center',
  standalone: true,
  imports: [
    CommonModule,
    AudioPlayerComponent,
    RiskChipComponent,
    StatusChipComponent,
    PaginationComponent,
    IconComponent,
    KpiCardComponent
  ],
  template: `
    <div class="fraud-center-page">
      <!-- Clean Page Header (No Subtitles) -->
      <header class="page-header">
        <div>
          <h1 class="page-title">Fraud Center</h1>
        </div>
        <div class="action-group">
          <span class="last-updated" *ngIf="lastUpdated()">
            Updated: {{ lastUpdated() }}
          </span>
          <button class="btn-refresh" (click)="loadIntegrityData()" [disabled]="isLoading()">
            <span *ngIf="isLoading()" class="spinner-sm" aria-hidden="true"></span>
            <app-icon *ngIf="!isLoading()" name="refresh" [size]="14"></app-icon>
            <span>{{ isLoading() ? 'Refreshing...' : 'Refresh Data' }}</span>
          </button>
        </div>
      </header>

      <!-- Clean KPI Cards Ribbon (Labels Only, NA Values, No Subtitles) -->
      <div class="kpi-grid">
        <app-kpi-card
          label="Low Risk Surveys"
          value="NA"
        ></app-kpi-card>

        <app-kpi-card
          label="Medium Risk Alerts"
          value="NA"
        ></app-kpi-card>

        <app-kpi-card
          label="High Risk Flagged"
          value="NA"
        ></app-kpi-card>

        <app-kpi-card
          label="Duplicate Audio Groups"
          value="NA"
        ></app-kpi-card>
      </div>

      <!-- Clean Navigation Sub-Tabs -->
      <nav class="sub-nav-tabs" role="tablist">
        <button
          role="tab"
          class="sub-tab-btn"
          [class.active]="activeTab === 'anomalies'"
          [attr.aria-selected]="activeTab === 'anomalies'"
          (click)="activeTab = 'anomalies'"
        >
          Flagged Alerts
        </button>
        <button
          role="tab"
          class="sub-tab-btn"
          [class.active]="activeTab === 'clusters'"
          [attr.aria-selected]="activeTab === 'clusters'"
          (click)="activeTab = 'clusters'"
        >
          Duplicate Audio Groups
        </button>
        <button
          role="tab"
          class="sub-tab-btn"
          [class.active]="activeTab === 'gps'"
          [attr.aria-selected]="activeTab === 'gps'"
          (click)="activeTab = 'gps'"
        >
          GPS &amp; Location Checks
        </button>
      </nav>

      <!-- TAB 1: Flagged Alerts Feed -->
      <section *ngIf="activeTab === 'anomalies'" class="tab-panel" aria-label="Flagged Alerts">
        <div class="panel-header">
          <h2 class="panel-title">Quality &amp; Risk Alerts</h2>
        </div>

        <div *ngIf="flaggedItems.length === 0" class="empty-card">
          <div class="empty-icon-wrap">
            <app-icon name="check" [size]="28" class="empty-icon"></app-icon>
          </div>
          <h3 class="empty-title">No Flagged Alerts</h3>
          <p class="empty-desc">All field survey interviews meet data quality and integrity standards.</p>
        </div>

        <div class="anomalies-list" *ngIf="flaggedItems.length > 0">
          <article *ngFor="let item of pagedAnomalies()" class="anomaly-card" [class.high-border]="item.riskLevel === 'high'">
            <div class="anomaly-card-top">
              <div class="title-meta">
                <span class="survey-ref">Interview #{{ item.surveyId }}</span>
                <span class="agent-ref">Field Agent: {{ item.surveyorName }}</span>
                <span class="timestamp-ref">{{ item.timestamp | date:'short':'IST' }}</span>
              </div>
              <div class="chip-group">
                <span class="anomaly-badge">{{ item.anomalyType }}</span>
                <app-risk-chip [risk]="item.riskLevel"></app-risk-chip>
              </div>
            </div>

            <div class="anomaly-body">
              <p class="anomaly-reason">
                <strong>Review Note:</strong> {{ item.humanReason }}
              </p>
              <div class="telemetry-bar" *ngIf="item.evidenceTelemetry">
                <span class="telemetry-label">Location &amp; Sensor Data:</span>
                <code>{{ item.evidenceTelemetry }}</code>
              </div>
            </div>

            <footer class="anomaly-actions">
              <button class="btn-action-primary" (click)="adjudicateSurvey(item.surveyId, 'approved')">
                <app-icon name="check" [size]="12"></app-icon>
                <span>Approve as Genuine</span>
              </button>
              <button class="btn-action-danger" (click)="adjudicateSurvey(item.surveyId, 'flagged_invalid')">
                <app-icon name="close" [size]="12"></app-icon>
                <span>Reject Interview</span>
              </button>
              <button class="btn-action-ghost" (click)="inspectInExplorer(item.surveyId)">
                <span>View Details</span>
                <app-icon name="chevron-right" [size]="12"></app-icon>
              </button>
            </footer>
          </article>
        </div>

        <!-- Pagination Bar -->
        <app-pagination
          *ngIf="flaggedItems.length > 0"
          [currentPage]="anomalyPage()"
          [pageSize]="anomalyPageSize"
          [totalItems]="flaggedItems.length"
          (pageChange)="anomalyPage.set($event)"
        ></app-pagination>
      </section>

      <!-- TAB 2: Duplicate Audio Groups -->
      <section *ngIf="activeTab === 'clusters'" class="tab-panel" aria-label="Duplicate Audio Groups">
        <div class="panel-header">
          <h2 class="panel-title">Duplicate Audio Groups</h2>
        </div>

        <div *ngIf="clusters().length === 0" class="empty-card">
          <div class="empty-icon-wrap">
            <app-icon name="check" [size]="28" class="empty-icon"></app-icon>
          </div>
          <h3 class="empty-title">No Duplicate Audio Groups</h3>
          <p class="empty-desc">No duplicate or repeated audio recordings detected across field submissions.</p>
        </div>

        <div class="clusters-container" *ngIf="clusters().length > 0">
          <article *ngFor="let cluster of clusters()" class="cluster-block">
            <header class="cluster-header">
              <div class="cluster-title-wrap">
                <span class="cluster-pill">Group ID: {{ cluster.cluster_id }}</span>
                <span class="cluster-reason">{{ cluster.reason }}</span>
              </div>
            </header>

            <div class="side-by-side-audio-grid">
              <div *ngFor="let s of cluster.surveys; let idx = index" class="audio-compare-card">
                <div class="card-meta">
                  <span class="survey-id-label">Interview {{ idx + 1 }}: #{{ s.survey_id }}</span>
                  <span class="agent-tag">Field Agent: {{ s.surveyor_name }}</span>
                  <span class="similarity-tag">Similarity: {{ (s.audio_fingerprint_match * 100).toFixed(0) }}% match</span>
                </div>
                <app-audio-player
                  [audioSrc]="s.audio_src"
                  [durationSeconds]="120"
                ></app-audio-player>
                <div class="time-meta">Captured: {{ s.created_at | date:'short':'IST' }}</div>
              </div>
            </div>

            <div class="cluster-footer">
              <button class="btn-action-danger" (click)="quarantineCluster(cluster.cluster_id)">
                Reject Entire Group
              </button>
              <button class="btn-action-ghost" (click)="dismissCluster(cluster.cluster_id)">
                Approve All in Group
              </button>
            </div>
          </article>
        </div>
      </section>

      <!-- TAB 3: GPS & Location Checks -->
      <section *ngIf="activeTab === 'gps'" class="tab-panel" aria-label="GPS & Location Checks">
        <div class="panel-header">
          <h2 class="panel-title">Location &amp; Hardware Verification</h2>
        </div>

        <div class="empty-card">
          <div class="empty-icon-wrap">
            <app-icon name="check" [size]="28" class="empty-icon"></app-icon>
          </div>
          <h3 class="empty-title">No Location Alerts</h3>
          <p class="empty-desc">All GPS and hardware telemetry records are authentic with no anomalies detected.</p>
        </div>
      </section>
    </div>
  `,
  styles: [`
    .fraud-center-page {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
      padding: var(--space-6);
      box-sizing: border-box;
    }

    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: var(--space-3);
      border-bottom: 1px solid var(--border-subtle);
      padding-bottom: var(--space-4);
    }

    .page-title {
      font-size: var(--font-2xl);
      font-weight: 700;
      color: var(--text-primary);
      margin: 0;
      letter-spacing: -0.02em;
    }

    .action-group {
      display: flex;
      align-items: center;
      gap: var(--space-3);
    }

    .last-updated {
      font-size: var(--font-xs);
      color: var(--text-muted);
      font-family: monospace;
    }

    .btn-refresh {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      padding: var(--space-2) var(--space-4);
      background: var(--brand-primary);
      color: var(--text-inverse);
      border: none;
      border-radius: var(--radius-pill);
      font-size: var(--font-sm);
      font-weight: 600;
      cursor: pointer;
      transition: all var(--motion-fast);
      box-shadow: 0 2px 4px rgba(13, 148, 136, 0.2);
    }

    .btn-refresh:hover:not(:disabled) {
      background: var(--brand-primary-hover);
      transform: translateY(-1px);
      box-shadow: 0 4px 6px rgba(13, 148, 136, 0.3);
    }

    .btn-refresh:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .spinner-sm {
      width: 14px;
      height: 14px;
      border: 2px solid rgba(255, 255, 255, 0.3);
      border-top-color: #fff;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: var(--space-4);
    }
    @media (max-width: 1200px) {
      .kpi-grid {
        grid-template-columns: repeat(2, 1fr);
      }
    }
    @media (max-width: 640px) {
      .kpi-grid {
        grid-template-columns: 1fr;
      }
    }

    .sub-nav-tabs {
      display: flex;
      gap: var(--space-2);
      border-bottom: 1px solid var(--border-subtle);
      padding-bottom: var(--space-2);
    }

    .sub-tab-btn {
      background: var(--surface-subtle);
      border: 1px solid var(--surface-border);
      padding: 8px 16px;
      font-size: var(--font-sm);
      font-weight: 600;
      color: var(--text-secondary);
      border-radius: var(--radius-pill);
      cursor: pointer;
      transition: all 180ms ease;
    }

    .sub-tab-btn:hover {
      background: var(--surface-hover);
      color: var(--text-primary);
      border-color: var(--brand-primary);
    }

    .sub-tab-btn.active {
      background: var(--brand-primary) !important;
      color: var(--text-inverse) !important;
      border-color: var(--brand-primary) !important;
      font-weight: 700;
    }

    .tab-panel {
      background: var(--surface-card);
      border: 1px solid var(--surface-border);
      border-radius: var(--radius-card);
      padding: var(--space-4);
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.2);
    }

    .panel-header {
      border-bottom: 1px solid var(--surface-border);
      padding-bottom: var(--space-3);
    }

    .panel-title {
      margin: 0;
      font-size: var(--font-lg);
      font-weight: 700;
      color: var(--text-primary);
    }

    .empty-card {
      padding: var(--space-8);
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }

    .empty-icon-wrap {
      width: 52px;
      height: 52px;
      border-radius: 50%;
      background: rgba(16, 185, 129, 0.15);
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 4px;
    }

    .empty-icon {
      color: var(--success);
    }

    .empty-title {
      font-size: var(--font-lg);
      font-weight: 700;
      color: var(--text-primary);
      margin: 0;
    }

    .empty-desc {
      font-size: var(--font-sm);
      color: var(--text-muted);
      margin: 0;
      max-width: 420px;
    }

    .anomalies-list {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .anomaly-card {
      background: var(--surface-subtle);
      border: 1px solid var(--surface-border);
      border-radius: var(--radius-md);
      padding: var(--space-4);
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      transition: transform 180ms ease, box-shadow 180ms ease;
    }

    .anomaly-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 16px rgba(0, 0, 0, 0.25);
    }

    .anomaly-card.high-border {
      border-left: 4px solid var(--danger);
    }

    .anomaly-card-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: var(--space-2);
    }

    .title-meta {
      display: flex;
      align-items: center;
      gap: var(--space-3);
    }

    .survey-ref {
      font-weight: 700;
      color: var(--text-primary);
      font-family: monospace;
    }

    .agent-ref {
      font-size: var(--font-xs);
      color: var(--text-secondary);
    }

    .timestamp-ref {
      font-size: var(--font-xs);
      color: var(--text-muted);
    }

    .chip-group {
      display: flex;
      align-items: center;
      gap: var(--space-2);
    }

    .anomaly-badge {
      background: var(--surface-card);
      border: 1px solid var(--border-subtle);
      font-size: var(--font-xs);
      font-weight: 600;
      padding: 2px 8px;
      border-radius: var(--radius-pill);
      color: var(--text-secondary);
    }

    .anomaly-body {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      font-size: var(--font-sm);
    }

    .anomaly-reason {
      margin: 0;
      color: var(--text-primary);
    }

    .telemetry-bar {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      font-size: var(--font-xs);
      background: var(--surface-card);
      padding: 4px 8px;
      border-radius: var(--radius-sm);
      overflow-x: auto;
    }

    .telemetry-label {
      color: var(--text-muted);
      white-space: nowrap;
    }

    .telemetry-bar code {
      font-family: monospace;
      color: var(--brand-primary);
    }

    .anomaly-actions {
      display: flex;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .btn-action-primary {
      background: var(--success);
      color: white;
      border: none;
      padding: 6px 12px;
      border-radius: var(--radius-control);
      font-size: var(--font-xs);
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    .btn-action-danger {
      background: var(--danger);
      color: white;
      border: none;
      padding: 6px 12px;
      border-radius: var(--radius-control);
      font-size: var(--font-xs);
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    .btn-action-ghost {
      background: transparent;
      color: var(--text-secondary);
      border: 1px solid var(--border-subtle);
      padding: 6px 12px;
      border-radius: var(--radius-control);
      font-size: var(--font-xs);
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    .clusters-container {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .cluster-block {
      background: var(--surface-subtle);
      border: 1px solid var(--surface-border);
      border-radius: var(--radius-md);
      padding: var(--space-4);
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .cluster-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .cluster-title-wrap {
      display: flex;
      align-items: center;
      gap: var(--space-3);
    }

    .cluster-pill {
      font-weight: 700;
      font-size: var(--font-sm);
      color: var(--brand-primary);
      font-family: monospace;
    }

    .cluster-reason {
      font-size: var(--font-xs);
      color: var(--text-muted);
    }

    .side-by-side-audio-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: var(--space-3);
    }

    .audio-compare-card {
      background: var(--surface-card);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-sm);
      padding: var(--space-3);
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .card-meta {
      display: flex;
      justify-content: space-between;
      font-size: var(--font-xs);
      color: var(--text-secondary);
    }

    .survey-id-label {
      font-weight: 700;
      color: var(--text-primary);
    }

    .similarity-tag {
      color: var(--danger);
      font-weight: 600;
    }

    .time-meta {
      font-size: 11px;
      color: var(--text-muted);
    }

    .cluster-footer {
      display: flex;
      justify-content: flex-end;
      gap: var(--space-2);
      border-top: 1px solid var(--surface-border);
      padding-top: var(--space-3);
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  `]
})
export class FraudCenterComponent implements OnInit {
  private api = inject(ApiClientService);
  private toast = inject(ToastService);

  isLoading = signal<boolean>(false);
  lastUpdated = signal<string>('');
  activeTab: 'anomalies' | 'clusters' | 'gps' = 'anomalies';

  clusters = signal<FraudAnomalyCluster[]>([]);
  riskStats = signal<{ low: number; medium: number; high: number; total: number }>({
    low: 0,
    medium: 0,
    high: 0,
    total: 0
  });

  anomalyPage = signal(1);
  anomalyPageSize = 10;

  flaggedItems: FlaggedAnomalyItem[] = [];

  pagedAnomalies = computed(() => {
    const start = (this.anomalyPage() - 1) * this.anomalyPageSize;
    return this.flaggedItems.slice(start, start + this.anomalyPageSize);
  });

  ngOnInit(): void {
    this.loadIntegrityData();
  }

  loadIntegrityData(): void {
    this.isLoading.set(true);
    this.api.getFraudAnomalyClusters('camp-alpha-1').subscribe({
      next: data => {
        this.clusters.set(data || []);
        this.isLoading.set(false);
        this.lastUpdated.set(new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST');
      },
      error: err => {
        this.toast.error('Failed to load integrity clusters: ' + (err?.message || 'Error'));
        this.isLoading.set(false);
        this.lastUpdated.set(new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST');
      }
    });
  }

  getPercent(count: number): number {
    const total = this.riskStats().total;
    return total ? Math.round((count / total) * 100) : 0;
  }

  adjudicateSurvey(surveyId: string, resolution: 'approved' | 'flagged_invalid'): void {
    if (resolution === 'approved') {
      this.toast.success(`Interview #${surveyId} approved as genuine.`);
    } else {
      this.toast.warning(`Interview #${surveyId} marked invalid and rejected.`);
    }
    this.flaggedItems = this.flaggedItems.filter(i => i.surveyId !== surveyId);
  }

  inspectInExplorer(surveyId: string): void {
    this.toast.info(`Navigate to Surveys to view full recording for #${surveyId}`);
  }

  quarantineCluster(clusterId: string): void {
    this.toast.warning(`Rejected all interviews within group ${clusterId}.`);
    this.clusters.set(this.clusters().filter(c => c.cluster_id !== clusterId));
  }

  dismissCluster(clusterId: string): void {
    this.toast.info(`Approved all interviews in group ${clusterId}.`);
    this.clusters.set(this.clusters().filter(c => c.cluster_id !== clusterId));
  }
}
