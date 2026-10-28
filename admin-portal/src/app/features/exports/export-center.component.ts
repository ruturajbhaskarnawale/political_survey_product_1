import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SurveyAdminService } from '../../core/services/survey-admin.service';

@Component({
  selector: 'app-export-center',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="export-container">
      <div class="header-row">
        <div>
          <h2>Verified Multi-Format Export Center (F18)</h2>
          <p class="subtitle">Download research-grade datasets in CSV, JSON, or ODK format with cryptographic SHA-256 hash manifests</p>
        </div>
      </div>

      <div class="export-grid">
        <!-- CSV Card -->
        <div class="export-card">
          <div class="card-icon">📊</div>
          <h3>Flat Tabular CSV</h3>
          <p>Spreadsheet format for SPSS, Stata, R, and Excel analysis. Includes GPS, redacted transcripts, topics, and fraud levels.</p>
          <button class="btn-download" (click)="download('csv')">Download Verified CSV</button>
        </div>

        <!-- JSON Card -->
        <div class="export-card">
          <div class="card-icon">⚡</div>
          <h3>Structured JSON</h3>
          <p>Complete hierarchical survey bundles with nested audio timestamps, telemetry samples, and classification details.</p>
          <button class="btn-download" (click)="download('json')">Download Full JSON</button>
        </div>

        <!-- ODK Card -->
        <div class="export-card">
          <div class="card-icon">📱</div>
          <h3>ODK / KoboToolbox</h3>
          <p>XForm and submission-compatible schema format for legacy monitoring dashboards and partner polling pipelines.</p>
          <button class="btn-download" (click)="download('odk')">Download ODK XML/JSON</button>
        </div>
      </div>

      <!-- Hash Manifest Display -->
      <div class="manifest-box" *ngIf="lastExportSha()">
        <h4>Cryptographic Hash Verification Manifest (F6 & F18):</h4>
        <p class="manifest-text">
          SHA-256: <code>{{ lastExportSha() }}</code>
        </p>
        <p class="audit-note">✓ File generated and recorded in tenant immutable <code>AccessLog</code>.</p>
      </div>
    </div>
  `,
  styles: [`
    .export-container { padding: 24px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    .header-row { margin-bottom: 24px; }
    h2 { margin: 0; color: #1e293b; font-size: 24px; }
    .subtitle { margin: 4px 0 0; color: #64748b; font-size: 14px; }
    .export-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-bottom: 24px; }
    .export-card { background: white; border: 1px solid #e2e8f0; border-radius: 8px; padding: 24px; display: flex; flex-direction: column; text-align: center; }
    .card-icon { font-size: 36px; margin-bottom: 12px; }
    .export-card h3 { margin: 0 0 8px; font-size: 18px; color: #0f172a; }
    .export-card p { font-size: 13px; color: #64748b; margin: 0 0 20px; flex: 1; }
    .btn-download { background: #3b82f6; color: white; border: none; padding: 10px 16px; border-radius: 6px; font-weight: 600; cursor: pointer; }
    .btn-download:hover { background: #2563eb; }
    .manifest-box { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 16px; color: #166534; }
    .manifest-box h4 { margin: 0 0 8px; font-size: 14px; }
    .manifest-text code { background: #dcfce7; padding: 3px 6px; border-radius: 4px; font-size: 13px; word-break: break-all; }
    .audit-note { font-size: 12px; margin: 8px 0 0; color: #15803d; }
  `]
})
export class ExportCenterComponent {
  lastExportSha = signal<string | null>(null);

  constructor(private adminService: SurveyAdminService) {}

  download(format: string): void {
    this.adminService.exportData('camp-alpha-1', format).subscribe({
      next: (res) => {
        const sha = res.headers.get('X-Export-SHA256');
        this.lastExportSha.set(sha);

        // Trigger browser file download
        const blob = new Blob([res.body], { type: format === 'csv' ? 'text/csv' : 'application/json' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `survey_export_camp_alpha_1.${format === 'csv' ? 'csv' : 'json'}`;
        a.click();
        window.URL.revokeObjectURL(url);
      },
      error: (err) => {
        if (err.status === 403) {
          alert('EXPORT BLOCKED: Active Election Silent Period Blackout Window in effect under Representation of the People Act 1951 Section 126!');
        } else {
          alert(`Export failed: ${err.message || 'Server error'}`);
        }
      }
    });
  }
}

