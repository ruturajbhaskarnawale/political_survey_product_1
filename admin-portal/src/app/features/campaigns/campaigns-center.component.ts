import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiClientService } from '../../core/api/api-client.service';
import { CampaignSummary } from '../../core/api/api.models';
import { DialogComponent } from '../../shared/components/dialog/dialog.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-campaigns-center',
  standalone: true,
  imports: [CommonModule, FormsModule, DialogComponent, IconComponent],
  template: `
    <div class="campaigns-page">
      <!-- Page Header -->
      <header class="page-header">
        <div>
          <h1 class="page-title">Campaigns & Field Clusters</h1>
        </div>
        <div class="header-badges">
          <button class="btn-primary" (click)="openCreateModal()">
            <app-icon name="plus" [size]="14"></app-icon>
            <span>Create New Campaign</span>
          </button>
        </div>
      </header>

      <!-- KPI Summary Cards -->
      <section class="kpi-grid" aria-label="Campaign Metrics">
        <div class="kpi-card">
          <span class="kpi-label">Active Campaigns</span>
          <span class="kpi-value">NA</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Total Voter Interviews</span>
          <span class="kpi-value">NA</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Overall Target Goal</span>
          <span class="kpi-value">NA</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Active Polling Booths</span>
          <span class="kpi-value">NA</span>
        </div>
      </section>

      <!-- Campaigns Grid Cards -->
      <main class="campaigns-grid" role="region" aria-label="Active Campaigns">
        <article *ngFor="let c of campaigns()" class="campaign-card" [class.active-card]="c.is_active">
          <div class="card-top">
            <div class="title-group">
              <span class="campaign-id-tag">{{ c.campaign_id }}</span>
              <h2 class="campaign-name">{{ c.name }}</h2>
            </div>
            <span class="status-pill" [class.active]="c.is_active">
              <app-icon [name]="c.is_active ? 'check' : 'close'" [size]="12"></app-icon>
              <span>{{ c.is_active ? 'Active Campaign' : 'Completed' }}</span>
            </span>
          </div>

          <div class="campaign-stats-row">
            <div class="stat-col">
              <span class="sc-label">Surveys Collected</span>
              <span class="sc-val">{{ c.total_surveys }} / {{ c.target_quota }}</span>
            </div>
            <div class="stat-col">
              <span class="sc-label">Goal Progress</span>
              <span class="sc-val font-bold">{{ Math.round((c.total_surveys / c.target_quota) * 100) }}%</span>
            </div>
            <div class="stat-col">
              <span class="sc-label">Organization</span>
              <span class="sc-val font-mono">{{ c.tenant_id }}</span>
            </div>
          </div>

          <div class="progress-bar-wrap">
            <div
              class="progress-fill"
              [style.width.%]="Math.min(100, (c.total_surveys / c.target_quota) * 100)"
            ></div>
          </div>

          <footer class="card-footer">
            <span class="launch-date">Created: {{ c.created_at | date:'mediumDate':'IST' }}</span>
            <div class="btn-group">
              <button class="btn-card-action" (click)="selectCampaign(c.campaign_id)">
                Select Campaign
              </button>
            </div>
          </footer>
        </article>

        <div *ngIf="campaigns().length === 0 && !isLoading()" class="empty-state">
          No campaigns found. Click "Create New Campaign" to get started.
        </div>
      </main>

      <!-- Create Campaign Modal -->
      <app-dialog
        [isOpen]="isCreateOpen"
        title="Create New Campaign"
        (closed)="isCreateOpen = false"
      >
        <div class="create-form">
          <div class="form-group">
            <label for="newCampName">Campaign Name</label>
            <input
              id="newCampName"
              type="text"
              [(ngModel)]="newCampName"
              placeholder="e.g. Ward 18 Field Survey"
              class="form-input"
            />
          </div>

          <div class="form-group">
            <label for="newCampQuota">Target Voter Goal</label>
            <input
              id="newCampQuota"
              type="number"
              [(ngModel)]="newCampQuota"
              placeholder="e.g. 500"
              class="form-input"
            />
          </div>
        </div>

        <div dialog-actions class="modal-actions">
          <button class="btn-cancel" (click)="isCreateOpen = false">Cancel</button>
          <button class="btn-primary" (click)="submitCreateCampaign()" [disabled]="isSubmitting">
            {{ isSubmitting ? 'Creating...' : 'Create Campaign' }}
          </button>
        </div>
      </app-dialog>
    </div>
  `,
  styles: [`
    .campaigns-page {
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

    .btn-primary {
      background: var(--brand-primary);
      color: white;
      border: none;
      padding: 6px 14px;
      border-radius: var(--radius-control);
      font-size: 12px;
      font-weight: 700;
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

    .campaigns-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
      gap: var(--space-4);
    }

    .campaign-card {
      background: var(--surface-card);
      border: 1px solid var(--surface-border);
      border-radius: var(--radius-card);
      padding: var(--space-4);
      display: flex;
      flex-direction: column;
      gap: 12px;
      transition: border-color 0.2s;
    }

    .campaign-card.active-card {
      border-color: var(--brand-primary);
    }

    .card-top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
    }

    .campaign-id-tag {
      font-family: monospace;
      font-size: 11px;
      color: var(--brand-primary);
      background: rgba(15, 118, 110, 0.1);
      padding: 2px 6px;
      border-radius: 4px;
      font-weight: 700;
    }

    .campaign-name {
      margin: 4px 0 0 0;
      font-size: 15px;
      font-weight: 700;
      color: var(--text-primary);
    }

    .status-pill {
      font-size: 11px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: var(--radius-full);
      display: inline-flex;
      align-items: center;
      gap: 4px;
      background: var(--surface-subtle);
      border: 1px solid var(--surface-border);
      color: var(--text-muted);
    }

    .status-pill.active {
      background: var(--status-verified-bg);
      color: var(--status-verified);
      border-color: var(--status-verified);
    }

    .campaign-stats-row {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 8px;
      background: var(--surface-subtle);
      padding: 10px;
      border-radius: var(--radius-control);
    }

    .stat-col { display: flex; flex-direction: column; }
    .sc-label { font-size: 11px; color: var(--text-muted); }
    .sc-val { font-size: 12px; color: var(--text-primary); margin-top: 2px; }
    .font-bold { font-weight: 700; }
    .font-mono { font-family: monospace; }

    .progress-bar-wrap {
      height: 6px;
      background: var(--surface-subtle);
      border-radius: 3px;
      overflow: hidden;
      border: 1px solid var(--surface-border);
    }

    .progress-fill {
      height: 100%;
      background: var(--brand-primary);
      border-radius: 3px;
    }

    .card-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-top: 8px;
      border-top: 1px solid var(--surface-border);
    }

    .launch-date { font-size: 11px; color: var(--text-muted); }

    .btn-card-action {
      background: var(--surface-subtle);
      border: 1px solid var(--surface-border);
      color: var(--text-secondary);
      padding: 4px 10px;
      border-radius: var(--radius-control);
      font-size: 11px;
      cursor: pointer;
      font-weight: 600;
    }

    .empty-state {
      grid-column: 1 / -1;
      text-align: center;
      padding: 32px;
      background: var(--surface-card);
      border-radius: var(--radius-card);
      border: 1px solid var(--surface-border);
      color: var(--text-muted);
      font-size: 13px;
    }

    .create-form {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .form-group label {
      font-size: 11px;
      font-weight: 700;
      color: var(--text-secondary);
    }

    .form-input {
      background: var(--surface-canvas);
      border: 1px solid var(--surface-border);
      padding: 8px 10px;
      border-radius: var(--radius-control);
      color: var(--text-primary);
      font-size: 12px;
      outline: none;
    }

    .modal-actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
    }

    .btn-cancel {
      background: var(--surface-subtle);
      border: 1px solid var(--surface-border);
      color: var(--text-secondary);
      padding: 6px 14px;
      border-radius: var(--radius-control);
      cursor: pointer;
      font-size: 12px;
      font-weight: 600;
    }
  `]
})
export class CampaignsCenterComponent implements OnInit {
  private api = inject(ApiClientService);
  private toast = inject(ToastService);

  readonly Math = Math;

  isLoading = signal<boolean>(false);
  campaigns = signal<CampaignSummary[]>([]);

  isCreateOpen = false;
  isSubmitting = false;
  newCampName = '';
  newCampQuota = 500;

  ngOnInit(): void {
    this.loadCampaigns();
  }

  loadCampaigns(): void {
    this.isLoading.set(true);
    this.api.getCampaigns().subscribe({
      next: data => {
        this.campaigns.set(data);
        this.isLoading.set(false);
      },
      error: err => {
        this.toast.error('Failed to load campaigns: ' + err.message);
        this.isLoading.set(false);
      }
    });
  }

  openCreateModal(): void {
    this.newCampName = '';
    this.newCampQuota = 500;
    this.isCreateOpen = true;
  }

  submitCreateCampaign(): void {
    if (!this.newCampName.trim()) {
      this.toast.error('Please enter a campaign name');
      return;
    }

    this.isSubmitting = true;
    this.api.createCampaign(this.newCampName.trim(), this.newCampQuota).subscribe({
      next: res => {
        this.toast.success(`Campaign '${res.name}' created successfully!`);
        this.isSubmitting = false;
        this.isCreateOpen = false;
        this.loadCampaigns();
      },
      error: err => {
        this.toast.error('Failed to create campaign: ' + err.message);
        this.isSubmitting = false;
      }
    });
  }

  selectCampaign(campaignId: string): void {
    this.toast.info(`Switched active workspace focus to campaign ${campaignId}`);
  }
}
