import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiClientService } from '../../core/api/api-client.service';
import { VerificationCallback } from '../../core/api/api.models';
import { DialogComponent } from '../../shared/components/dialog/dialog.component';
import { StatusChipComponent } from '../../shared/components/status-chip/status-chip.component';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { KpiCardComponent } from '../../shared/components/kpi-card/kpi-card.component';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-callbacks',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DialogComponent,
    StatusChipComponent,
    PaginationComponent,
    IconComponent,
    KpiCardComponent
  ],
  template: `
    <div class="callbacks-page">
      <!-- Clean Page Header (No Subtitles) -->
      <header class="header-row">
        <div>
          <h1 class="page-title">Verification Callbacks</h1>
        </div>
        <div class="action-group">
          <span class="last-updated" *ngIf="lastUpdated()">
            Updated: {{ lastUpdated() }}
          </span>
          <button class="btn-sample" (click)="openSampleModal()" [disabled]="isLoading()">
            <app-icon name="plus" [size]="14"></app-icon>
            <span>Generate Sample</span>
          </button>
          <button class="btn-refresh" (click)="loadCallbacks()" [disabled]="isLoading()">
            <span *ngIf="isLoading()" class="spinner-sm" aria-hidden="true"></span>
            <app-icon *ngIf="!isLoading()" name="refresh" [size]="14"></app-icon>
            <span>{{ isLoading() ? 'Refreshing...' : 'Refresh' }}</span>
          </button>
        </div>
      </header>

      <!-- Clean KPI Cards Ribbon (Labels Only, NA Values, No Subtitles) -->
      <div class="kpi-grid">
        <app-kpi-card
          label="Pending Callbacks"
          value="NA"
        ></app-kpi-card>

        <app-kpi-card
          label="Verified Interviews"
          value="NA"
        ></app-kpi-card>

        <app-kpi-card
          label="Disputed Interviews"
          value="NA"
        ></app-kpi-card>

        <app-kpi-card
          label="Contact Success Rate"
          value="NA"
        ></app-kpi-card>
      </div>

      <!-- Empty State -->
      <div *ngIf="!isLoading() && callbacks().length === 0" class="empty-card" role="region" aria-label="Callbacks Status">
        <div class="empty-icon-wrap">
          <app-icon name="phone" [size]="28" class="empty-icon"></app-icon>
        </div>
        <h3 class="empty-title">No Pending Callbacks</h3>
        <p class="empty-desc">There are currently no verification callbacks queued. Click "Generate Sample" to draw field interviews for quality checks.</p>
      </div>

      <!-- Callbacks Table Card -->
      <div *ngIf="callbacks().length > 0" class="table-card">
        <table class="callback-table" role="table">
          <thead>
            <tr>
              <th scope="col">Callback ID</th>
              <th scope="col">Interview ID</th>
              <th scope="col">Sample Category</th>
              <th scope="col">Phone &amp; Attempts</th>
              <th scope="col">Call Status</th>
              <th scope="col">Supervisor Notes</th>
              <th scope="col" class="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let cb of pagedCallbacks()">
              <td><code>{{ cb.callback_id }}</code></td>
              <td><strong>{{ cb.survey_id }}</strong></td>
              <td>
                <span class="reason-tag" [class.oversample]="cb.sampling_reason.includes('oversample')">
                  {{ cb.sampling_reason }}
                </span>
              </td>
              <td>
                <span class="phone-masked">{{ cb.phone_masked || 'NA' }}</span>
                <span class="attempts-pill">Attempt {{ cb.attempts_count || 0 }}/3</span>
              </td>
              <td>
                <app-status-chip [status]="cb.status"></app-status-chip>
              </td>
              <td class="notes-cell">
                <span class="notes-text">{{ cb.outcome_notes || '—' }}</span>
              </td>
              <td class="text-right">
                <div class="action-buttons" *ngIf="cb.status === 'pending'">
                  <button class="btn-action-verify" (click)="openOutcomeModal(cb)">
                    Log Outcome
                  </button>
                </div>
                <span *ngIf="cb.status !== 'pending'" class="completed-badge">
                  <app-icon name="check" [size]="12"></app-icon>
                  <span>Recorded</span>
                </span>
              </td>
            </tr>
          </tbody>
        </table>

        <!-- Table Pagination -->
        <app-pagination
          [currentPage]="currentPage()"
          [pageSize]="pageSize"
          [totalItems]="callbacks().length"
          (pageChange)="currentPage.set($event)"
        ></app-pagination>
      </div>

      <!-- Outcome Dialog (Clean, No Subtitles) -->
      <app-dialog
        [isOpen]="activeCallback() !== null"
        title="Log Verification Call Outcome"
        (closed)="closeOutcomeModal()"
      >
        <div *ngIf="activeCallback()" class="modal-form">
          <div class="survey-info-strip">
            <span>Interview ID: <strong>{{ activeCallback()!.survey_id }}</strong></span>
            <span>Category: <code>{{ activeCallback()!.sampling_reason }}</code></span>
          </div>

          <div class="form-group">
            <label for="disposition">Call Outcome <span class="required-star">*</span></label>
            <select id="disposition" class="input-control" [(ngModel)]="outcomeStatus">
              <option value="confirmed">Confirmed Citizen Interview (Verified)</option>
              <option value="disputed_ghost">Disputed Interview (Citizen denies being surveyed)</option>
              <option value="wrong_person">Wrong Person Contacted</option>
              <option value="unreachable">Phone Number Unreachable</option>
              <option value="busy">Line Busy / No Answer (Retry Needed)</option>
            </select>
          </div>

          <div class="form-group">
            <label for="auditNotes">Supervisor Notes <span class="required-star">*</span></label>
            <textarea
              id="auditNotes"
              class="textarea-control"
              [(ngModel)]="outcomeNotes"
              placeholder="Record summary of call with citizen (e.g. Citizen confirmed interview questions and responses)..."
              rows="3"
            ></textarea>
          </div>
        </div>

        <div dialog-actions class="dialog-actions-row">
          <button class="btn-cancel" (click)="closeOutcomeModal()">Cancel</button>
          <button
            class="btn-save"
            (click)="saveOutcome()"
            [disabled]="isSaving() || !outcomeNotes.trim()"
          >
            <span>{{ isSaving() ? 'Saving...' : 'Save Outcome' }}</span>
          </button>
        </div>
      </app-dialog>

      <!-- Generate Sample Modal (Clean, No Subtitles) -->
      <app-dialog
        [isOpen]="isSampleModalOpen()"
        title="Generate Verification Sample"
        (closed)="closeSampleModal()"
      >
        <div class="sample-params">
          <div class="param-row">
            <span class="param-label">Standard Sample Rate:</span>
            <span class="param-val">1.0% of completed surveys</span>
          </div>
          <div class="param-row">
            <span class="param-label">High-Risk Follow-up Rate:</span>
            <span class="param-val">100% of high-risk surveys</span>
          </div>
          <div class="param-row">
            <span class="param-label">Campaign Scope:</span>
            <span class="param-val">camp-alpha-1 (Maharashtra Pilot)</span>
          </div>
        </div>

        <div dialog-actions class="dialog-actions-row">
          <button class="btn-cancel" (click)="closeSampleModal()">Cancel</button>
          <button class="btn-sample" (click)="executeSampleGeneration()" [disabled]="isSaving()">
            <span>{{ isSaving() ? 'Generating...' : 'Generate Sample' }}</span>
          </button>
        </div>
      </app-dialog>
    </div>
  `,
  styles: [`
    .callbacks-page {
      padding: var(--space-6);
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
      box-sizing: border-box;
    }

    .header-row {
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

    .btn-sample {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      padding: var(--space-2) var(--space-4);
      background: var(--surface-raised);
      color: var(--text-primary);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-pill);
      font-size: var(--font-sm);
      font-weight: 600;
      cursor: pointer;
      transition: all var(--motion-fast);
    }

    .btn-sample:hover:not(:disabled) {
      background: var(--surface-hover);
      border-color: var(--brand-primary);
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

    .btn-refresh:disabled, .btn-sample:disabled {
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

    .table-card {
      background: var(--surface-card);
      border: 1px solid var(--surface-border);
      border-radius: var(--radius-card);
      overflow: hidden;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.2);
    }

    .callback-table {
      width: 100%;
      border-collapse: collapse;
      font-size: var(--font-sm);
      text-align: left;
    }

    .callback-table th {
      background: var(--surface-subtle);
      color: var(--text-secondary);
      font-weight: 700;
      padding: var(--space-3) var(--space-4);
      border-bottom: 2px solid var(--surface-border);
    }

    .callback-table td {
      padding: var(--space-3) var(--space-4);
      border-bottom: 1px solid var(--surface-border);
      color: var(--text-primary);
      vertical-align: middle;
    }

    .text-right {
      text-align: right;
    }

    .reason-tag {
      background: var(--surface-subtle);
      padding: 2px 8px;
      border-radius: var(--radius-pill);
      font-size: var(--font-xs);
      font-weight: 600;
      color: var(--text-secondary);
      border: 1px solid var(--border-subtle);
    }

    .reason-tag.oversample {
      background: var(--status-offtopic-bg);
      color: var(--status-offtopic);
      font-weight: 700;
    }

    .phone-masked {
      font-family: monospace;
      font-size: var(--font-xs);
      font-weight: 600;
      display: block;
    }

    .attempts-pill {
      font-size: 11px;
      color: var(--text-muted);
    }

    .notes-cell {
      max-width: 240px;
    }

    .notes-text {
      font-size: var(--font-xs);
      color: var(--text-secondary);
    }

    .btn-action-verify {
      background: var(--brand-primary);
      color: var(--text-inverse);
      border: none;
      padding: 6px 12px;
      border-radius: var(--radius-control);
      font-size: var(--font-xs);
      font-weight: 700;
      cursor: pointer;
      transition: all var(--motion-fast);
    }

    .btn-action-verify:hover {
      background: var(--brand-primary-hover);
    }

    .completed-badge {
      font-size: var(--font-xs);
      font-weight: 700;
      color: var(--success);
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    .empty-card {
      background: var(--surface-card);
      border: 1px solid var(--surface-border);
      border-radius: var(--radius-card);
      padding: var(--space-8);
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.2);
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
      max-width: 440px;
    }

    .modal-form {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .survey-info-strip {
      background: var(--surface-subtle);
      padding: 10px 12px;
      border-radius: var(--radius-control);
      display: flex;
      justify-content: space-between;
      font-size: var(--font-xs);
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

    .required-star {
      color: var(--danger);
    }

    .input-control, .textarea-control {
      padding: 8px 10px;
      border: 1px solid var(--surface-border);
      border-radius: var(--radius-control);
      background: var(--surface-canvas);
      color: var(--text-primary);
      font-size: 12px;
      outline: none;
      font-family: inherit;
      transition: border-color var(--motion-fast);
    }

    .input-control:focus, .textarea-control:focus {
      border-color: var(--brand-primary);
    }

    .dialog-actions-row {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
    }

    .btn-cancel {
      background: var(--surface-subtle);
      border: 1px solid var(--surface-border);
      color: var(--text-secondary);
      padding: 8px 16px;
      border-radius: var(--radius-control);
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }

    .btn-save {
      background: var(--brand-primary);
      color: var(--text-inverse);
      border: none;
      padding: 8px 16px;
      border-radius: var(--radius-control);
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      transition: all var(--motion-fast);
    }

    .btn-save:hover:not(:disabled) {
      background: var(--brand-primary-hover);
    }

    .btn-save:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .sample-params {
      display: flex;
      flex-direction: column;
      gap: 10px;
      background: var(--surface-subtle);
      padding: 14px;
      border-radius: var(--radius-control);
      font-size: 12px;
    }

    .param-row {
      display: flex;
      justify-content: space-between;
    }

    .param-label {
      color: var(--text-muted);
    }

    .param-val {
      font-weight: 700;
      color: var(--text-primary);
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  `]
})
export class CallbacksComponent implements OnInit {
  private readonly client = inject(ApiClientService);
  private readonly toast = inject(ToastService);

  callbacks = signal<VerificationCallback[]>([]);
  activeCallback = signal<VerificationCallback | null>(null);
  isSampleModalOpen = signal(false);
  isLoading = signal(false);
  isSaving = signal(false);
  lastUpdated = signal<string>('');

  currentPage = signal(1);
  pageSize = 10;
  pagedCallbacks = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.callbacks().slice(start, start + this.pageSize);
  });

  outcomeStatus = 'confirmed';
  outcomeNotes = '';

  ngOnInit(): void {
    this.loadCallbacks();
  }

  loadCallbacks(): void {
    this.isLoading.set(true);
    this.client.getCallbacks().subscribe({
      next: items => {
        this.callbacks.set(items || []);
        this.currentPage.set(1);
        this.isLoading.set(false);
        this.lastUpdated.set(new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST');
      },
      error: err => {
        this.isLoading.set(false);
        this.toast.error('Failed to load callbacks: ' + (err?.message || 'Error'));
        this.lastUpdated.set(new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST');
      }
    });
  }

  openOutcomeModal(cb: VerificationCallback): void {
    this.activeCallback.set(cb);
    this.outcomeStatus = 'confirmed';
    this.outcomeNotes = 'Citizen verified and confirmed in-person interview details.';
  }

  closeOutcomeModal(): void {
    this.activeCallback.set(null);
  }

  saveOutcome(): void {
    const cb = this.activeCallback();
    if (!cb) return;

    this.isSaving.set(true);
    this.client.logCallbackOutcome(cb.callback_id, this.outcomeStatus, this.outcomeNotes).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.toast.success(
          'Verification Outcome Recorded',
          `Callback for Interview ${cb.survey_id} recorded with status: ${this.outcomeStatus}`
        );
        this.closeOutcomeModal();
        this.loadCallbacks();
      },
      error: err => {
        this.isSaving.set(false);
        this.toast.error('Failed to record callback outcome: ' + (err?.message || 'Error'));
      }
    });
  }

  openSampleModal(): void {
    this.isSampleModalOpen.set(true);
  }

  closeSampleModal(): void {
    this.isSampleModalOpen.set(false);
  }

  executeSampleGeneration(): void {
    this.isSaving.set(true);
    this.client.generateCallbackSample('camp-alpha-1', 1.0).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.toast.success(
          'Verification Sample Generated',
          `Quality sample drawn and added to the callbacks queue.`
        );
        this.closeSampleModal();
        this.loadCallbacks();
      },
      error: err => {
        this.isSaving.set(false);
        this.toast.error('Failed to generate verification sample: ' + (err?.message || 'Error'));
      }
    });
  }
}
