import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiClientService } from '../../core/api/api-client.service';
import { ReviewQueueItem } from '../../core/api/api.models';
import { AudioPlayerComponent } from '../../shared/components/audio-player/audio-player.component';
import { DialogComponent } from '../../shared/components/dialog/dialog.component';
import { StatusChipComponent } from '../../shared/components/status-chip/status-chip.component';
import { RiskChipComponent } from '../../shared/components/risk-chip/risk-chip.component';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { KpiCardComponent } from '../../shared/components/kpi-card/kpi-card.component';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-review-queue',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AudioPlayerComponent,
    DialogComponent,
    StatusChipComponent,
    RiskChipComponent,
    PaginationComponent,
    IconComponent,
    KpiCardComponent
  ],
  template: `
    <div class="review-page">
      <!-- Clean Page Header (No Subtitles) -->
      <header class="header-row">
        <div>
          <h1 class="page-title">Review Queue</h1>
        </div>
        <div class="action-group">
          <span class="last-updated" *ngIf="lastUpdated()">
            Updated: {{ lastUpdated() }}
          </span>
          <button class="btn-refresh" (click)="loadQueue()" [disabled]="isLoading()">
            <span *ngIf="isLoading()" class="spinner-sm" aria-hidden="true"></span>
            <app-icon *ngIf="!isLoading()" name="refresh" [size]="14"></app-icon>
            <span>{{ isLoading() ? 'Refreshing...' : 'Refresh Queue' }}</span>
          </button>
        </div>
      </header>

      <!-- Clean KPI Cards Ribbon (Labels Only, NA Values, No Subtitles) -->
      <div class="kpi-grid">
        <app-kpi-card
          label="Pending Reviews"
          value="NA"
        ></app-kpi-card>

        <app-kpi-card
          label="Verified Reviews"
          value="NA"
        ></app-kpi-card>

        <app-kpi-card
          label="Average Accuracy"
          value="NA"
        ></app-kpi-card>

        <app-kpi-card
          label="Escalated Items"
          value="NA"
        ></app-kpi-card>
      </div>

      <!-- Empty State -->
      <div *ngIf="!isLoading() && queue().length === 0" class="empty-card" role="region" aria-label="Review Queue Status">
        <div class="empty-icon-wrap">
          <app-icon name="check" [size]="28" class="empty-icon"></app-icon>
        </div>
        <h3 class="empty-title">All Reviews Up to Date</h3>
        <p class="empty-desc">There are no interviews currently waiting for supervisor review.</p>
      </div>

      <!-- Queue Table Card -->
      <div *ngIf="queue().length > 0" class="table-card">
        <table class="review-table" role="table">
          <thead>
            <tr>
              <th scope="col">Review Status</th>
              <th scope="col">Voter Response</th>
              <th scope="col">Detected Topic</th>
              <th scope="col">AI Confidence</th>
              <th scope="col">Audio Recording</th>
              <th scope="col" class="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let item of pagedQueue()">
              <td>
                <app-status-chip [status]="item.review_status"></app-status-chip>
              </td>
              <td class="quote-cell">
                <blockquote class="verbatim-quote" lang="mr">"{{ item.evidence_text }}"</blockquote>
                <span class="survey-id-tag">Interview ID: <code>{{ item.survey_id }}</code></span>
              </td>
              <td>
                <span class="topic-tag">{{ item.topic }}</span>
                <div *ngIf="item.sentiment" class="sub-sentiment">
                  Sentiment: <em>{{ item.sentiment | titlecase }}</em>
                </div>
              </td>
              <td>
                <span class="conf-badge" [class.low-conf]="item.confidence < 0.70">
                  {{ (item.confidence * 100).toFixed(0) }}%
                </span>
              </td>
              <td class="audio-cell">
                <app-audio-player
                  [audioSrc]="getAudioUrl(item.survey_id)"
                  [startMs]="item.start_ms"
                  [endMs]="item.end_ms"
                ></app-audio-player>
              </td>
              <td class="text-right">
                <button
                  class="btn-review"
                  (click)="openCorrectionModal(item)"
                  [attr.aria-label]="'Review interview ' + item.survey_id"
                >
                  <app-icon name="search" [size]="12"></app-icon>
                  <span>Review Item</span>
                </button>
              </td>
            </tr>
          </tbody>
        </table>

        <!-- Table Pagination -->
        <app-pagination
          [currentPage]="currentPage()"
          [pageSize]="pageSize"
          [totalItems]="queue().length"
          (pageChange)="currentPage.set($event)"
        ></app-pagination>
      </div>

      <!-- Accessible Review Modal Dialog (Clean, No Subtitles) -->
      <app-dialog
        [isOpen]="selectedItem() !== null"
        title="Review Interview Classification"
        (closed)="closeModal()"
      >
        <div *ngIf="selectedItem()" class="modal-form">
          <div class="evidence-preview">
            <span class="field-label">VOTER'S SPOKEN RESPONSE</span>
            <div class="evidence-quote-box" lang="mr">"{{ selectedItem()!.evidence_text }}"</div>
          </div>

          <div class="form-grid">
            <div class="form-group">
              <label for="correctTopic">Topic</label>
              <input
                id="correctTopic"
                type="text"
                class="input-control"
                [(ngModel)]="correctedTopic"
                placeholder="e.g. Roads, Water, Electricity"
              />
            </div>

            <div class="form-group">
              <label for="correctSentiment">Voter Sentiment</label>
              <select id="correctSentiment" class="input-control" [(ngModel)]="correctedSentiment">
                <option value="negative">Negative</option>
                <option value="neutral">Neutral</option>
                <option value="positive">Positive</option>
              </select>
            </div>

            <div class="form-group">
              <label for="correctRelevance">Relevance Category</label>
              <select id="correctRelevance" class="input-control" [(ngModel)]="correctedRelevance">
                <option value="political">Relevant</option>
                <option value="non-political">Not Relevant</option>
                <option value="uncertain">Unsure</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label for="auditReason">
              Supervisor Review Notes <span class="required-star">*</span>
            </label>
            <textarea
              id="auditReason"
              class="textarea-control"
              [(ngModel)]="correctionReason"
              placeholder="Provide review notes or reasons for this update (minimum 10 characters)..."
              rows="3"
            ></textarea>
            <span class="char-count">{{ correctionReason.length }} characters</span>
          </div>
        </div>

        <div dialog-actions class="dialog-actions-row">
          <button class="btn-cancel" (click)="closeModal()">Cancel</button>
          <button
            class="btn-save"
            (click)="submitCorrection()"
            [disabled]="isSaving() || !correctedTopic || correctionReason.length < 10"
          >
            <span>{{ isSaving() ? 'Saving Review...' : 'Save Review' }}</span>
          </button>
        </div>
      </app-dialog>
    </div>
  `,
  styles: [`
    .review-page {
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

    .table-card {
      background: var(--surface-card);
      border: 1px solid var(--surface-border);
      border-radius: var(--radius-card);
      overflow: hidden;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.2);
    }

    .review-table {
      width: 100%;
      border-collapse: collapse;
      font-size: var(--font-sm);
      text-align: left;
    }

    .review-table th {
      background: var(--surface-subtle);
      color: var(--text-secondary);
      font-weight: 700;
      padding: var(--space-3) var(--space-4);
      border-bottom: 2px solid var(--surface-border);
    }

    .review-table td {
      padding: var(--space-3) var(--space-4);
      border-bottom: 1px solid var(--surface-border);
      color: var(--text-primary);
      vertical-align: middle;
    }

    .quote-cell {
      max-width: 320px;
    }

    .verbatim-quote {
      margin: 0 0 4px;
      font-style: italic;
      color: var(--text-primary);
      line-height: 1.4;
      font-size: var(--font-sm);
    }

    .survey-id-tag {
      font-size: var(--font-xs);
      color: var(--text-muted);
    }

    .survey-id-tag code {
      font-family: monospace;
    }

    .topic-tag {
      font-weight: 700;
      color: var(--text-primary);
      font-size: var(--font-sm);
    }

    .sub-sentiment {
      font-size: var(--font-xs);
      color: var(--text-muted);
      margin-top: 2px;
    }

    .conf-badge {
      padding: 3px 8px;
      border-radius: var(--radius-pill);
      font-weight: 700;
      font-size: var(--font-xs);
      background: var(--surface-subtle);
      color: var(--text-secondary);
    }

    .conf-badge.low-conf {
      background: var(--status-offtopic-bg);
      color: var(--status-offtopic);
    }

    .audio-cell {
      min-width: 240px;
      max-width: 300px;
    }

    .text-right {
      text-align: right;
    }

    .btn-review {
      background: var(--surface-subtle);
      color: var(--brand-primary);
      border: 1px solid var(--brand-primary);
      padding: 6px 12px;
      border-radius: var(--radius-control);
      font-size: var(--font-xs);
      cursor: pointer;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: all var(--motion-fast);
    }

    .btn-review:hover {
      background: var(--brand-primary);
      color: var(--text-inverse);
      transform: translateY(-1px);
      box-shadow: 0 4px 8px rgba(0, 0, 0, 0.25);
    }

    .btn-review:active {
      transform: translateY(1px) scale(0.97);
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
      max-width: 420px;
    }

    /* Modal Form */
    .modal-form {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .evidence-preview {
      background: var(--surface-subtle);
      border-left: 3px solid var(--brand-primary);
      padding: 12px;
      border-radius: 4px;
    }

    .field-label {
      font-size: 10px;
      font-weight: 800;
      color: var(--text-muted);
      letter-spacing: 0.5px;
    }

    .evidence-quote-box {
      font-style: italic;
      font-size: 13px;
      color: var(--text-primary);
      margin-top: 4px;
      line-height: 1.4;
    }

    .form-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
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

    .char-count {
      font-size: 10px;
      color: var(--text-muted);
      text-align: right;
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

    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  `]
})
export class ReviewQueueComponent implements OnInit {
  private readonly client = inject(ApiClientService);
  private readonly toast = inject(ToastService);

  queue = signal<ReviewQueueItem[]>([]);
  selectedItem = signal<ReviewQueueItem | null>(null);
  isLoading = signal(false);
  isSaving = signal(false);
  lastUpdated = signal<string>('');

  currentPage = signal(1);
  pageSize = 10;
  pagedQueue = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.queue().slice(start, start + this.pageSize);
  });

  correctedTopic = '';
  correctedSentiment = 'negative';
  correctedRelevance = 'political';
  correctionReason = '';

  ngOnInit(): void {
    this.loadQueue();
  }

  loadQueue(): void {
    this.isLoading.set(true);
    this.client.getReviewQueue().subscribe({
      next: items => {
        this.queue.set(items || []);
        this.currentPage.set(1);
        this.isLoading.set(false);
        this.lastUpdated.set(new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST');
      },
      error: err => {
        this.isLoading.set(false);
        this.toast.error('Failed to load review queue: ' + (err?.message || 'Error'));
        this.lastUpdated.set(new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST');
      }
    });
  }

  getAudioUrl(surveyId: string): string {
    return `/api/v1/surveys/${surveyId}/audio`;
  }

  openCorrectionModal(item: ReviewQueueItem): void {
    this.selectedItem.set(item);
    this.correctedTopic = item.topic;
    this.correctedSentiment = item.sentiment || 'negative';
    this.correctedRelevance = item.relevance || 'political';
    this.correctionReason = '';
  }

  closeModal(): void {
    this.selectedItem.set(null);
  }

  submitCorrection(): void {
    const item = this.selectedItem();
    if (!item) return;

    this.isSaving.set(true);
    this.client.submitCorrection(
      item.classification_id,
      'topic',
      this.correctedTopic,
      this.correctionReason
    ).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.toast.success(
          'Review Saved Successfully',
          `Classification for interview ${item.survey_id} has been updated.`
        );
        this.closeModal();
        this.loadQueue();
      },
      error: err => {
        this.isSaving.set(false);
        this.toast.error('Failed to submit correction: ' + (err?.message || 'Error'));
      }
    });
  }
}
