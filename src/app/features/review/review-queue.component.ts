import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SurveyAdminService } from '../../core/services/survey-admin.service';
import { ReviewQueueItem } from '../../core/models/models';

@Component({
  selector: 'app-review-queue',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="review-container">
      <div class="header-row">
        <div>
          <h2>Supervisor Oversight & Review Queue (F7)</h2>
          <p class="subtitle">Human-in-the-loop review for low-confidence AI classifications with immutable audit logging</p>
        </div>
        <button class="btn-refresh" (click)="loadQueue()">Refresh Queue</button>
      </div>

      <div *ngIf="queue().length === 0" class="empty-state">
        <p>No pending review items. All survey classifications have met confidence thresholds!</p>
      </div>

      <div class="table-card" *ngIf="queue().length > 0">
        <table class="review-table">
          <thead>
            <tr>
              <th>Status</th>
              <th>Verbatim Evidence Quote</th>
              <th>AI Topic</th>
              <th>Confidence</th>
              <th>Audio Clip Offset</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let item of queue()">
              <td>
                <span class="status-badge" [class.needs-review]="item.review_status === 'needs_review'">
                  {{ item.review_status }}
                </span>
              </td>
              <td class="quote-cell">
                <em>"{{ item.evidence_text }}"</em>
              </td>
              <td><strong>{{ item.topic }}</strong></td>
              <td>
                <span class="conf-pill" [class.low-conf]="item.confidence < 0.70">
                  {{ (item.confidence * 100).toFixed(0) }}%
                </span>
              </td>
              <td>
                <button class="btn-audio" (click)="playClip(item)">
                  ▶ Play {{(item.start_ms / 1000).toFixed(1)}}s - {{(item.end_ms / 1000).toFixed(1)}}s
                </button>
              </td>
              <td>
                <button class="btn-review" (click)="openCorrection(item)">Review & Correct</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Correction Modal -->
      <div class="modal-overlay" *ngIf="selectedItem()">
        <div class="modal-card">
          <h3>Supervisor Correction & Audit Log</h3>
          <p class="modal-subtitle">DPDP Act & Survey Audit Compliance: Every correction records reviewer identity and reason.</p>

          <div class="modal-body">
            <label>Original Spoken Evidence:</label>
            <div class="evidence-box">"{{ selectedItem()!.evidence_text }}"</div>

            <label>Field to Correct: Civic Topic</label>
            <input type="text" class="input-field" [(ngModel)]="correctedTopic" placeholder="Enter corrected topic (e.g. Potholes & Road Damage)" />

            <label>Mandatory Audit Justification / Reason:</label>
            <textarea class="textarea-field" [(ngModel)]="correctionReason" placeholder="State reason why AI classification was inaccurate..."></textarea>
          </div>

          <div class="modal-actions">
            <button class="btn-cancel" (click)="selectedItem.set(null)">Cancel</button>
            <button class="btn-save" (click)="saveCorrection()" [disabled]="!correctedTopic || !correctionReason">
              Save Correction & Audit Trail
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .review-container { padding: 24px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    .header-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
    h2 { margin: 0; color: #1e293b; font-size: 24px; }
    .subtitle { margin: 4px 0 0; color: #64748b; font-size: 14px; }
    .btn-refresh { background: #3b82f6; color: white; border: none; padding: 8px 16px; border-radius: 6px; cursor: pointer; font-weight: 600; }
    .table-card { background: white; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; }
    .review-table { width: 100%; border-collapse: collapse; font-size: 13px; }
    .review-table th { background: #f8fafc; padding: 12px; text-align: left; border-bottom: 2px solid #e2e8f0; color: #475569; }
    .review-table td { padding: 12px; border-bottom: 1px solid #f1f5f9; vertical-align: middle; }
    .quote-cell { max-width: 320px; color: #334155; }
    .status-badge { background: #f1f5f9; padding: 3px 8px; border-radius: 4px; font-size: 11px; font-weight: 600; text-transform: uppercase; }
    .status-badge.needs-review { background: #fef3c7; color: #92400e; }
    .conf-pill { padding: 3px 8px; border-radius: 12px; font-weight: 700; font-size: 11px; background: #e2e8f0; }
    .conf-pill.low-conf { background: #fee2e2; color: #991b1b; }
    .btn-audio { background: #f1f5f9; border: 1px solid #cbd5e1; padding: 4px 10px; border-radius: 4px; font-size: 11px; cursor: pointer; font-weight: 600; }
    .btn-audio:hover { background: #e2e8f0; }
    .btn-review { background: #10b981; color: white; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer; font-weight: 600; font-size: 12px; }
    .empty-state { background: white; border: 1px solid #e2e8f0; padding: 40px; text-align: center; border-radius: 8px; color: #64748b; }
    .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 100; }
    .modal-card { background: white; border-radius: 8px; width: 500px; padding: 24px; box-shadow: 0 10px 25px rgba(0,0,0,0.2); }
    .modal-card h3 { margin: 0 0 4px; font-size: 18px; color: #0f172a; }
    .modal-subtitle { margin: 0 0 16px; font-size: 12px; color: #64748b; }
    .evidence-box { background: #f8fafc; border-left: 3px solid #3b82f6; padding: 10px; margin: 6px 0 16px; font-style: italic; font-size: 13px; }
    label { font-size: 12px; font-weight: 700; color: #475569; display: block; margin-bottom: 4px; }
    .input-field { width: 100%; padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 4px; margin-bottom: 12px; font-size: 13px; box-sizing: border-box; }
    .textarea-field { width: 100%; padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 4px; margin-bottom: 16px; height: 70px; font-size: 13px; box-sizing: border-box; font-family: inherit; }
    .modal-actions { display: flex; justify-content: flex-end; gap: 8px; }
    .btn-cancel { background: #f1f5f9; border: 1px solid #cbd5e1; padding: 8px 16px; border-radius: 4px; cursor: pointer; font-weight: 600; }
    .btn-save { background: #3b82f6; color: white; border: none; padding: 8px 16px; border-radius: 4px; cursor: pointer; font-weight: 600; }
    .btn-save:disabled { background: #94a3b8; cursor: not-allowed; }
  `]
})
export class ReviewQueueComponent implements OnInit {
  queue = signal<ReviewQueueItem[]>([]);
  selectedItem = signal<ReviewQueueItem | null>(null);
  correctedTopic = '';
  correctionReason = '';

  constructor(private adminService: SurveyAdminService) {}

  ngOnInit(): void {
    this.loadQueue();
  }

  loadQueue(): void {
    this.adminService.getReviewQueue().subscribe(items => this.queue.set(items));
  }

  playClip(item: ReviewQueueItem): void {
    alert(`Playing verified audio clip from ${(item.start_ms / 1000).toFixed(1)}s to ${(item.end_ms / 1000).toFixed(1)}s for Survey: ${item.survey_id}`);
  }

  openCorrection(item: ReviewQueueItem): void {
    this.selectedItem.set(item);
    this.correctedTopic = item.topic;
    this.correctionReason = '';
  }

  saveCorrection(): void {
    const item = this.selectedItem();
    if (!item) return;

    this.adminService.submitCorrection(item.classification_id, 'topic', this.correctedTopic, this.correctionReason)
      .subscribe(() => {
        alert('Correction and audit log persisted successfully!');
        this.selectedItem.set(null);
        this.loadQueue();
      });
  }
}

