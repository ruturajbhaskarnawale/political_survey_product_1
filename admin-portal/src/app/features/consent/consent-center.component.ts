import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiClientService } from '../../core/api/api-client.service';
import { ConsentStats, WithdrawalRequest } from '../../core/api/api.models';
import { DialogComponent } from '../../shared/components/dialog/dialog.component';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-consent-center',
  standalone: true,
  imports: [CommonModule, DialogComponent, PaginationComponent, IconComponent],
  template: `
    <div class="consent-center-page">
      <!-- Page Header -->
      <header class="page-header">
        <div>
          <h1 class="page-title">Consent & Data Privacy</h1>
        </div>
        <div class="header-badges">
          <button class="btn-secondary" (click)="loadConsentData()" [disabled]="isLoading()">
            <app-icon name="refresh" [size]="14"></app-icon>
            <span>{{ isLoading() ? 'Syncing...' : 'Refresh Status' }}</span>
          </button>
        </div>
      </header>

      <!-- KPI Summary Cards -->
      <section class="consent-kpis-grid" aria-label="Consent Metrics">
        <div class="kpi-card">
          <span class="kpi-label">Consent Rate</span>
          <span class="kpi-value highlight">NA</span>
        </div>

        <div class="kpi-card">
          <span class="kpi-label">Total Approached</span>
          <span class="kpi-value">NA</span>
        </div>

        <div class="kpi-card">
          <span class="kpi-label">Follow-up Permitted</span>
          <span class="kpi-value">NA</span>
        </div>

        <div class="kpi-card">
          <span class="kpi-label">Pending Purge Requests</span>
          <span class="kpi-value">NA</span>
        </div>
      </section>

      <!-- Statutory Notice Version Registry -->
      <section class="notice-card" aria-label="Consent Notices Registry">
        <div class="card-header">
          <h2 class="card-title">Consent Notice Registry</h2>
          <span class="card-pill">Notice ID: NA</span>
        </div>
        <div class="notice-meta-grid">
          <div class="meta-item">
            <span class="meta-label">Organization / Fiduciary</span>
            <span class="meta-val">NA</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">Specified Purpose</span>
            <span class="meta-val">NA</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">Retention Period</span>
            <span class="meta-val">NA</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">Contact Officer</span>
            <span class="meta-val">NA</span>
          </div>
        </div>
      </section>

      <!-- Citizen Withdrawal Queue -->
      <section class="queue-panel" aria-label="Citizen Withdrawal Queue">
        <div class="panel-header-row">
          <div>
            <h2 class="panel-title">Consent Withdrawal Requests</h2>
          </div>
        </div>

        <table class="withdrawal-table" aria-label="Withdrawal Queue Items">
          <thead>
            <tr>
              <th scope="col">Request ID</th>
              <th scope="col">Interview ID</th>
              <th scope="col">Request Date</th>
              <th scope="col">Data Status</th>
              <th scope="col">Verification Proof</th>
              <th scope="col" class="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let w of pagedWithdrawals()">
              <td class="font-mono font-bold">{{ w.withdrawal_id }}</td>
              <td class="font-mono">{{ w.survey_id }}</td>
              <td>{{ w.requested_at | date:'medium':'IST' }}</td>
              <td>
                <span
                  class="badge-w-status"
                  [class.pending]="w.status === 'pending_purge'"
                  [class.purged]="w.status === 'purged'"
                >
                  <app-icon [name]="w.status === 'pending_purge' ? 'clock' : 'check'" [size]="12"></app-icon>
                  <span>{{ w.status === 'pending_purge' ? 'Pending Purge' : 'Purged & Cleared' }}</span>
                </span>
              </td>
              <td>
                <code *ngIf="w.purge_hash" class="purge-hash">{{ w.purge_hash }}</code>
                <span *ngIf="!w.purge_hash" class="text-muted">Awaiting confirmation</span>
              </td>
              <td class="text-right">
                <button
                  *ngIf="w.status === 'pending_purge'"
                  class="btn-purge"
                  (click)="confirmPurge(w)"
                  [attr.aria-label]="'Execute purge for ' + w.withdrawal_id"
                >
                  <app-icon name="trash" [size]="12"></app-icon>
                  <span>Execute Purge</span>
                </button>
                <button
                  *ngIf="w.status === 'purged'"
                  class="btn-proof"
                  (click)="copyProof(w.purge_hash!)"
                  aria-label="Copy verification proof"
                >
                  <app-icon name="copy" [size]="12"></app-icon>
                  <span>Copy Proof</span>
                </button>
              </td>
            </tr>
            <tr *ngIf="withdrawals().length === 0">
              <td colspan="6" class="empty-cell">No pending withdrawal requests found.</td>
            </tr>
          </tbody>
        </table>

        <!-- Table Pagination -->
        <app-pagination
          [currentPage]="currentPage()"
          [pageSize]="pageSize"
          [totalItems]="withdrawals().length"
          (pageChange)="currentPage.set($event)"
        ></app-pagination>
      </section>

      <!-- Confirmation Dialog with Focus Trap -->
      <app-dialog
        [isOpen]="isPurgeDialogOpen"
        title="Confirm Data Purge"
        (closed)="isPurgeDialogOpen = false"
      >
        <div class="purge-dialog-body">
          <p class="warning-text">
            <app-icon name="alert-triangle" [size]="16"></app-icon>
            <strong>Permanent Action:</strong> You are executing a certified data purge for Interview
            <code>{{ pendingWithdrawal?.survey_id }}</code>.
          </p>
          <ul class="purge-steps">
            <li>Raw audio recording will be permanently deleted.</li>
            <li>Interview notes and transcript turns will be cleared.</li>
            <li>Location and timestamp details will be removed.</li>
            <li>A permanent completion verification proof will be recorded.</li>
          </ul>
        </div>

        <div dialog-actions class="dialog-actions">
          <button class="btn-cancel" (click)="isPurgeDialogOpen = false">Cancel</button>
          <button class="btn-danger-confirm" (click)="executeConfirmedPurge()" [disabled]="isPurging">
            {{ isPurging ? 'Purging Records...' : 'Confirm Purge' }}
          </button>
        </div>
      </app-dialog>
    </div>
  `,
  styles: [`
    .consent-center-page {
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

    .consent-kpis-grid {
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
    .kpi-value.highlight { color: var(--brand-primary); }

    .notice-card {
      background: var(--surface-card);
      border: 1px solid var(--surface-border);
      border-radius: var(--radius-card);
      padding: var(--space-4);
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .card-title {
      font-size: 16px;
      font-weight: 700;
      color: var(--text-primary);
      margin: 0;
    }

    .card-pill {
      background: var(--surface-subtle);
      border: 1px solid var(--surface-border);
      color: var(--brand-secondary);
      font-size: 11px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: var(--radius-sm);
    }

    .notice-meta-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: var(--space-3);
      background: var(--surface-subtle);
      padding: var(--space-3);
      border-radius: var(--radius-control);
    }

    .meta-item { display: flex; flex-direction: column; }
    .meta-label { font-size: 11px; color: var(--text-muted); }
    .meta-val { font-size: 12px; font-weight: 700; color: var(--text-primary); margin-top: 2px; }

    .queue-panel {
      background: var(--surface-card);
      border: 1px solid var(--surface-border);
      border-radius: var(--radius-card);
      overflow-x: auto;
    }

    .panel-header-row {
      padding: var(--space-4);
      border-bottom: 1px solid var(--surface-border);
    }

    .panel-title { margin: 0; font-size: 16px; font-weight: 700; color: var(--text-primary); }

    .withdrawal-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
    }

    .withdrawal-table th {
      background: var(--surface-subtle);
      color: var(--text-muted);
      font-weight: 700;
      padding: 10px 14px;
      border-bottom: 2px solid var(--surface-border);
      text-align: left;
    }

    .withdrawal-table td {
      padding: 10px 14px;
      border-bottom: 1px solid var(--surface-border);
      color: var(--text-primary);
    }

    .empty-cell {
      text-align: center;
      padding: 24px;
      color: var(--text-muted);
      font-style: italic;
    }

    .font-mono { font-family: monospace; }
    .font-bold { font-weight: 700; }
    .text-right { text-align: right; }
    .text-muted { color: var(--text-muted); font-size: 11px; }

    .badge-w-status {
      font-size: 11px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: var(--radius-full);
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    .badge-w-status.pending { background: var(--status-review-bg); color: var(--status-review); }
    .badge-w-status.purged { background: var(--status-verified-bg); color: var(--status-verified); }

    .purge-hash {
      font-family: monospace;
      font-size: 11px;
      color: var(--text-secondary);
    }

    .btn-purge {
      background: var(--status-offtopic);
      color: white;
      border: none;
      padding: 4px 10px;
      border-radius: var(--radius-control);
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    .btn-proof {
      background: var(--surface-subtle);
      border: 1px solid var(--surface-border);
      color: var(--text-secondary);
      padding: 4px 8px;
      border-radius: var(--radius-control);
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    .purge-dialog-body {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .warning-text {
      color: var(--status-offtopic);
      font-size: 13px;
      margin: 0;
      line-height: 1.5;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .purge-steps {
      margin: 0;
      padding-left: 20px;
      font-size: 12px;
      color: var(--text-secondary);
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .dialog-actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      margin-top: 8px;
    }

    .btn-cancel {
      background: var(--surface-subtle);
      border: 1px solid var(--surface-border);
      color: var(--text-secondary);
      padding: var(--control-padding);
      border-radius: var(--radius-control);
      cursor: pointer;
      font-size: 12px;
      font-weight: 600;
    }

    .btn-danger-confirm {
      background: var(--status-offtopic);
      color: white;
      border: none;
      padding: var(--control-padding);
      border-radius: var(--radius-control);
      font-weight: 700;
      font-size: 12px;
      cursor: pointer;
    }
  `]
})
export class ConsentCenterComponent implements OnInit {
  private api = inject(ApiClientService);
  private toast = inject(ToastService);

  isLoading = signal<boolean>(false);
  stats = signal<ConsentStats | null>(null);
  withdrawals = signal<WithdrawalRequest[]>([]);

  currentPage = signal(1);
  pageSize = 10;
  pagedWithdrawals = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.withdrawals().slice(start, start + this.pageSize);
  });

  isPurgeDialogOpen = false;
  pendingWithdrawal: WithdrawalRequest | null = null;
  isPurging = false;

  ngOnInit(): void {
    this.loadConsentData();
  }

  loadConsentData(): void {
    this.isLoading.set(true);
    this.api.getConsentStats('camp-alpha-1').subscribe({
      next: s => this.stats.set(s),
      error: err => this.toast.error('Failed to load consent stats: ' + err.message)
    });

    this.api.getWithdrawals('camp-alpha-1').subscribe({
      next: w => {
        this.withdrawals.set(w);
        this.isLoading.set(false);
      },
      error: err => {
        this.toast.error('Failed to load withdrawals queue: ' + err.message);
        this.isLoading.set(false);
      }
    });
  }

  confirmPurge(w: WithdrawalRequest): void {
    this.pendingWithdrawal = w;
    this.isPurgeDialogOpen = true;
  }

  executeConfirmedPurge(): void {
    if (!this.pendingWithdrawal) return;
    this.isPurging = true;

    this.api.executePurge(this.pendingWithdrawal.withdrawal_id).subscribe({
      next: res => {
        this.toast.success(`Purge completed! Verification proof: ${res.purge_hash.substring(0, 16)}...`);
        this.isPurging = false;
        this.isPurgeDialogOpen = false;
        this.pendingWithdrawal = null;
        this.loadConsentData();
      },
      error: err => {
        this.toast.error('Failed to execute purge: ' + err.message);
        this.isPurging = false;
      }
    });
  }

  copyProof(hash: string): void {
    navigator.clipboard.writeText(hash).then(
      () => this.toast.success('Purge proof copied to clipboard!'),
      () => this.toast.error('Failed to copy proof')
    );
  }
}
