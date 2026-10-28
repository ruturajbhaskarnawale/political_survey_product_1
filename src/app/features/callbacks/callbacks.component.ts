import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SurveyAdminService } from '../../core/services/survey-admin.service';
import { VerificationCallback } from '../../core/models/models';

@Component({
  selector: 'app-callbacks',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="callbacks-container">
      <div class="header-row">
        <div>
          <h2>Respondent Verification Callbacks (F10)</h2>
          <p class="subtitle">Stratified re-contact sampling oversampling high-fraud scores to detect ghost interviews</p>
        </div>
        <div class="btn-group">
          <button class="btn-sample" (click)="generateSample()">+ Generate Audit Sample</button>
          <button class="btn-refresh" (click)="loadCallbacks()">Refresh</button>
        </div>
      </div>

      <div *ngIf="callbacks().length === 0" class="empty-state">
        <p>No pending callbacks. Click "Generate Audit Sample" to generate stratified audit cases from completed surveys.</p>
      </div>

      <div class="table-card" *ngIf="callbacks().length > 0">
        <table class="callback-table">
          <thead>
            <tr>
              <th>Callback ID</th>
              <th>Survey ID</th>
              <th>Sampling Reason</th>
              <th>Status</th>
              <th>Outcome Notes</th>
              <th>Verify Outcome</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let cb of callbacks()">
              <td><code>{{ cb.callback_id }}</code></td>
              <td><strong>{{ cb.survey_id }}</strong></td>
              <td>
                <span class="reason-tag" [class.oversample]="cb.sampling_reason.includes('oversample')">
                  {{ cb.sampling_reason }}
                </span>
              </td>
              <td>
                <span class="status-chip" [class.confirmed]="cb.status === 'confirmed'" [class.disputed]="cb.status === 'disputed_ghost'">
                  {{ cb.status }}
                </span>
              </td>
              <td>{{ cb.outcome_notes || 'Pending call verification' }}</td>
              <td>
                <div class="action-buttons" *ngIf="cb.status === 'pending'">
                  <button class="btn-confirm" (click)="logOutcome(cb, 'confirmed')">Confirm Verified</button>
                  <button class="btn-dispute" (click)="logOutcome(cb, 'disputed_ghost')">Dispute Ghost</button>
                </div>
                <span *ngIf="cb.status !== 'pending'" class="completed-label">Completed</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
  styles: [`
    .callbacks-container { padding: 24px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    .header-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
    h2 { margin: 0; color: #1e293b; font-size: 24px; }
    .subtitle { margin: 4px 0 0; color: #64748b; font-size: 14px; }
    .btn-group { display: flex; gap: 8px; }
    .btn-sample { background: #8b5cf6; color: white; border: none; padding: 8px 16px; border-radius: 6px; cursor: pointer; font-weight: 600; }
    .btn-refresh { background: #3b82f6; color: white; border: none; padding: 8px 16px; border-radius: 6px; cursor: pointer; font-weight: 600; }
    .table-card { background: white; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; }
    .callback-table { width: 100%; border-collapse: collapse; font-size: 13px; }
    .callback-table th { background: #f8fafc; padding: 12px; text-align: left; border-bottom: 2px solid #e2e8f0; color: #475569; }
    .callback-table td { padding: 12px; border-bottom: 1px solid #f1f5f9; vertical-align: middle; }
    .reason-tag { background: #f1f5f9; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 600; }
    .reason-tag.oversample { background: #fee2e2; color: #991b1b; }
    .status-chip { padding: 3px 8px; border-radius: 12px; font-size: 11px; font-weight: 700; background: #e2e8f0; }
    .status-chip.confirmed { background: #dcfce7; color: #166534; }
    .status-chip.disputed { background: #fee2e2; color: #991b1b; }
    .action-buttons { display: flex; gap: 6px; }
    .btn-confirm { background: #10b981; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 11px; font-weight: 600; }
    .btn-dispute { background: #ef4444; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 11px; font-weight: 600; }
    .completed-label { color: #64748b; font-size: 12px; font-weight: 600; }
    .empty-state { background: white; border: 1px solid #e2e8f0; padding: 40px; text-align: center; border-radius: 8px; color: #64748b; }
  `]
})
export class CallbacksComponent implements OnInit {
  callbacks = signal<VerificationCallback[]>([]);

  constructor(private adminService: SurveyAdminService) {}

  ngOnInit(): void {
    this.loadCallbacks();
  }

  loadCallbacks(): void {
    this.adminService.getCallbacks().subscribe(items => this.callbacks.set(items));
  }

  generateSample(): void {
    this.adminService.generateCallbackSample().subscribe(() => {
      alert('Stratified audit sample generated! High and medium fraud risks prioritized.');
      this.loadCallbacks();
    });
  }

  logOutcome(cb: VerificationCallback, status: string): void {
    const notes = prompt(`Enter supervisor audit notes for Survey ${cb.survey_id}:`, status === 'confirmed' ? 'Citizen verified interview.' : 'Citizen stated no surveyor visited.');
    if (notes === null) return;

    this.adminService.logCallbackOutcome(cb.callback_id, status, notes).subscribe(() => {
      alert('Callback outcome recorded successfully.');
      this.loadCallbacks();
    });
  }
}

