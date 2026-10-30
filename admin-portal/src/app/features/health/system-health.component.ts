import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiClientService } from '../../core/api/api-client.service';
import { PipelineHealthData } from '../../core/api/api.models';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-system-health',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <div class="health-page">
      <!-- Page Header -->
      <header class="page-header">
        <div>
          <h1 class="page-title">System & Pipeline Health</h1>
        </div>
        <div class="header-badges">
          <button class="btn-secondary" (click)="loadHealth()" [disabled]="isLoading()">
            <app-icon name="refresh" [size]="14"></app-icon>
            <span>{{ isLoading() ? 'Probing...' : 'Refresh Status' }}</span>
          </button>
        </div>
      </header>

      <!-- KPI Summary Cards -->
      <section class="kpi-grid" aria-label="System Health Metrics">
        <div class="kpi-card">
          <span class="kpi-label">Processing Status</span>
          <span class="kpi-value highlight">NA</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Active Queue Tasks</span>
          <span class="kpi-value">NA</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Voice Recognition Pipeline</span>
          <span class="kpi-value">NA</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">AI Classification Engine</span>
          <span class="kpi-value">NA</span>
        </div>
      </section>

      <!-- High-Level Service Status Banner -->
      <section class="status-banner operational" aria-label="Overall Service Status">
        <div class="banner-icon"><app-icon name="check" [size]="20"></app-icon></div>
        <div class="banner-text">
          <h2 class="banner-title">Data Ingestion & Audio Processing Pipeline</h2>
          <span class="banner-sub">{{ health() ? ('Queue depth: ' + health()!.queue_depth + ' tasks in progress.') : 'All pipeline services operational.' }}</span>
        </div>
      </section>

      <div *ngIf="!health() && !isLoading()" class="empty-state">
        <app-icon name="alert-circle" [size]="28"></app-icon>
        <h3>No Pipeline Telemetry Available</h3>
        <p>Telemetry stream awaiting active worker heartbeat signals from backend service.</p>
      </div>

      <!-- Pipeline Stages Flow Cards -->
      <section *ngIf="health() as h" class="stages-grid" aria-label="Pipeline Stages">
        <div class="stage-card">
          <div class="stage-num">01</div>
          <div class="stage-content">
            <h3 class="stage-title">Audio Upload & Verification</h3>
            <div class="stage-stats">
              <span>Active Tasks: <strong>{{ h.stages.audio_upload.active }}</strong></span>
              <span>Errors (1h): <strong [class.text-danger]="h.stages.audio_upload.failed_last_hour > 0">{{ h.stages.audio_upload.failed_last_hour }}</strong></span>
            </div>
            <span class="stage-status good">
              <app-icon name="check" [size]="12"></app-icon>
              <span>Normal Operation</span>
            </span>
          </div>
        </div>

        <div class="stage-card">
          <div class="stage-num">02</div>
          <div class="stage-content">
            <h3 class="stage-title">Voice Speech Recognition</h3>
            <div class="stage-stats">
              <span>Active Tasks: <strong>{{ h.stages.transcription.active }}</strong></span>
              <span>Average Speed: <strong>{{ h.stages.transcription.avg_duration_sec }}s</strong></span>
            </div>
            <span class="stage-status good">
              <app-icon name="check" [size]="12"></app-icon>
              <span>Speech Engine Ready</span>
            </span>
          </div>
        </div>

        <div class="stage-card">
          <div class="stage-num">03</div>
          <div class="stage-content">
            <h3 class="stage-title">Topic & Sentiment Analysis</h3>
            <div class="stage-stats">
              <span>Active Tasks: <strong>{{ h.stages.classification.active }}</strong></span>
              <span>Average Speed: <strong>{{ h.stages.classification.avg_duration_sec }}s</strong></span>
            </div>
            <span class="stage-status good">
              <app-icon name="check" [size]="12"></app-icon>
              <span>AI Classifier Ready</span>
            </span>
          </div>
        </div>

        <div class="stage-card">
          <div class="stage-num">04</div>
          <div class="stage-content">
            <h3 class="stage-title">Data Quality & Integrity Check</h3>
            <div class="stage-stats">
              <span>Active Tasks: <strong>{{ h.stages.fraud_eval.active }}</strong></span>
              <span>Average Speed: <strong>{{ h.stages.fraud_eval.avg_duration_sec }}s</strong></span>
            </div>
            <span class="stage-status good">
              <app-icon name="check" [size]="12"></app-icon>
              <span>Quality Checks Passing</span>
            </span>
          </div>
        </div>
      </section>

      <!-- Cost Tracking & External Provider Errors -->
      <div *ngIf="health() as h" class="two-col-layout">
        <!-- AI Processing Usage Card -->
        <section class="info-card" aria-label="AI Service Usage">
          <div class="card-header">
            <h2 class="card-title">Monthly AI Processing Usage</h2>
            <span class="card-tag">Current Month</span>
          </div>
          <div class="cost-grid">
            <div class="cost-item">
              <span class="c-label">Voice Audio Transcription</span>
              <span class="c-val font-mono font-bold">\${{ h.cost_tracking_usd.transcription_whisper.toFixed(2) }}</span>
            </div>
            <div class="cost-item">
              <span class="c-label">Topic & Sentiment Classification</span>
              <span class="c-val font-mono font-bold">\${{ h.cost_tracking_usd.classification_llm.toFixed(2) }}</span>
            </div>
            <div class="cost-item total">
              <span class="c-label">Total Monthly Cloud Usage</span>
              <span class="c-val font-mono font-bold text-primary">\${{ h.cost_tracking_usd.total_month.toFixed(2) }}</span>
            </div>
          </div>
        </section>

        <!-- Upstream Activity Card -->
        <section class="info-card" aria-label="Service Activity Log">
          <div class="card-header">
            <h2 class="card-title">Service Activity (Last 24 Hours)</h2>
            <span class="card-tag">Telemetry</span>
          </div>
          <div class="errors-list">
            <div *ngFor="let err of h.provider_errors_24h" class="error-item">
              <div class="err-top">
                <span class="err-prov font-bold">{{ err.provider }}</span>
                <span class="err-count font-mono">{{ err.count }} events</span>
              </div>
              <span class="err-desc">{{ err.error_type }}</span>
            </div>
            <div *ngIf="h.provider_errors_24h.length === 0" class="no-errors">
              All external services reported 100% successful requests.
            </div>
          </div>
        </section>
      </div>
    </div>
  `,
  styles: [`
    .health-page {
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
      margin-bottom: 2px;
    }

    .page-title {
      font-size: 22px;
      font-weight: 800;
      color: var(--text-primary);
      margin: 0;
    }

    .header-badges {
      display: flex;
      align-items: center;
      gap: var(--space-3);
    }

    .btn-secondary {
      background: var(--surface-card);
      color: var(--text-secondary);
      border: 1px solid var(--surface-border);
      padding: 6px 12px;
      border-radius: var(--radius-control);
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: var(--space-3);
    }
    .kpi-card {
      background: var(--surface-card);
      border: 1px solid var(--surface-border);
      border-radius: var(--radius-card);
      padding: var(--space-4);
      display: flex;
      flex-direction: column;
    }
    .kpi-label {
      font-size: 11px;
      color: var(--text-secondary);
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .kpi-value {
      font-size: 24px;
      font-weight: 800;
      color: var(--text-primary);
      margin-top: 4px;
    }
    .kpi-value.highlight { color: var(--status-verified); }

    .status-banner {
      background: var(--status-verified-bg);
      border: 1px solid var(--status-verified);
      color: var(--status-verified);
      padding: 14px 18px;
      border-radius: var(--radius-card);
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .banner-icon {
      background: var(--status-verified);
      color: white;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .banner-title { margin: 0; font-size: 14px; font-weight: 700; }
    .banner-sub { font-size: 12px; opacity: 0.9; margin-top: 2px; display: block; }

    .empty-state {
      padding: 32px;
      text-align: center;
      color: var(--text-muted);
      background: var(--surface-card);
      border-radius: var(--radius-card);
      border: 1px solid var(--surface-border);
    }
    .empty-state h3 { margin: 8px 0 4px 0; color: var(--text-primary); font-size: 15px; }
    .empty-state p { margin: 0; font-size: 12px; }

    .stages-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: var(--space-3);
    }

    .stage-card {
      background: var(--surface-card);
      border: 1px solid var(--surface-border);
      border-radius: var(--radius-card);
      padding: var(--space-4);
      display: flex;
      gap: 12px;
      align-items: flex-start;
    }

    .stage-num {
      font-family: monospace;
      font-size: 12px;
      font-weight: 700;
      color: var(--brand-primary);
      background: var(--surface-subtle);
      padding: 3px 6px;
      border-radius: 4px;
      border: 1px solid var(--surface-border);
    }

    .stage-content { display: flex; flex-direction: column; gap: 4px; flex: 1; }
    .stage-title { margin: 0; font-size: 13px; font-weight: 700; color: var(--text-primary); }
    .stage-stats { display: flex; justify-content: space-between; font-size: 11px; color: var(--text-secondary); }
    .stage-status.good {
      font-size: 11px;
      color: var(--status-verified);
      font-weight: 600;
      margin-top: 4px;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .text-danger { color: var(--status-offtopic); }

    .two-col-layout {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: var(--space-4);
    }
    @media (max-width: 900px) {
      .two-col-layout { grid-template-columns: 1fr; }
    }

    .info-card {
      background: var(--surface-card);
      border: 1px solid var(--surface-border);
      border-radius: var(--radius-card);
      padding: var(--space-4);
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .card-header { display: flex; justify-content: space-between; align-items: center; }
    .card-title { margin: 0; font-size: 15px; font-weight: 700; color: var(--text-primary); }
    .card-tag {
      font-size: 11px;
      font-weight: 700;
      background: var(--surface-subtle);
      border: 1px solid var(--surface-border);
      padding: 2px 6px;
      border-radius: 4px;
      color: var(--brand-secondary);
    }

    .cost-grid {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .cost-item {
      display: flex;
      justify-content: space-between;
      font-size: 12px;
      color: var(--text-secondary);
      padding: 8px 10px;
      background: var(--surface-subtle);
      border-radius: var(--radius-control);
    }

    .cost-item.total {
      border: 1px solid var(--brand-primary);
      background: rgba(15, 118, 110, 0.05);
    }

    .cost-item.total .c-label { font-weight: 700; color: var(--text-primary); }
    .cost-item.total .text-primary { color: var(--brand-primary); font-size: 13px; }

    .errors-list { display: flex; flex-direction: column; gap: 8px; }
    .error-item {
      background: var(--surface-subtle);
      border: 1px solid var(--surface-border);
      border-radius: var(--radius-control);
      padding: 8px 10px;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .err-top { display: flex; justify-content: space-between; font-size: 12px; }
    .err-prov { color: var(--text-primary); }
    .err-count { color: var(--status-review); }
    .err-desc { font-size: 11px; color: var(--text-muted); }
    .no-errors { font-size: 12px; color: var(--status-verified); padding: 8px 0; }
    .font-mono { font-family: monospace; }
    .font-bold { font-weight: 700; }
  `]
})
export class SystemHealthComponent implements OnInit {
  private api = inject(ApiClientService);
  private toast = inject(ToastService);

  isLoading = signal<boolean>(false);
  health = signal<PipelineHealthData | null>(null);

  ngOnInit(): void {
    this.loadHealth();
  }

  loadHealth(): void {
    this.isLoading.set(true);
    this.api.getPipelineHealth().subscribe({
      next: data => {
        this.health.set(data);
        this.isLoading.set(false);
      },
      error: err => {
        this.toast.error('Failed to probe pipeline health: ' + err.message);
        this.isLoading.set(false);
      }
    });
  }
}
