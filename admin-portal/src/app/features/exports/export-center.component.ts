import { Component, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiClientService } from '../../core/api/api-client.service';
import { ToastService } from '../../core/services/toast.service';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { KpiCardComponent } from '../../shared/components/kpi-card/kpi-card.component';

@Component({
  selector: 'app-export-center',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent, KpiCardComponent],
  template: `
    <div class="export-page">
      <!-- Clean Page Header (No Subtitles) -->
      <header class="header-row">
        <div>
          <h1 class="page-title">Export Center</h1>
        </div>
        <div class="action-group">
          <span class="last-updated" *ngIf="lastExportSha()">
            Last Digest Signed
          </span>
        </div>
      </header>

      <!-- Clean KPI Cards Ribbon (Labels Only, NA Values, No Subtitles) -->
      <div class="kpi-grid">
        <app-kpi-card
          label="Total Exports Generated"
          value="NA"
        ></app-kpi-card>

        <app-kpi-card
          label="Verified Datasets"
          value="NA"
        ></app-kpi-card>

        <app-kpi-card
          label="Privacy Redactions Applied"
          value="NA"
        ></app-kpi-card>

        <app-kpi-card
          label="Security Hash Verifications"
          value="NA"
        ></app-kpi-card>
      </div>

      <!-- Export Configuration & Scope Panel -->
      <div class="filter-panel card">
        <div class="filter-grid">
          <div class="filter-group">
            <label for="exportPurpose">Export Purpose <span class="required-star">*</span></label>
            <input
              id="exportPurpose"
              type="text"
              class="input-control"
              [(ngModel)]="exportPurpose"
              placeholder="e.g. Statistical sampling validation or research..."
            />
          </div>

          <div class="filter-group">
            <label for="areaFilter">Area Scope</label>
            <select id="areaFilter" class="input-control" [(ngModel)]="selectedArea">
              <option value="all">All Polling Booths (Entire Campaign)</option>
              <option value="booth-101">Booth 101 – 110 (North Ward)</option>
              <option value="booth-111">Booth 111 – 120 (South Ward)</option>
            </select>
          </div>

          <div class="filter-group checkbox-group">
            <label class="checkbox-label">
              <input type="checkbox" [(ngModel)]="isRedacted" />
              <span>Protect Personal Identifiers (Recommended)</span>
            </label>
          </div>
        </div>
      </div>

      <!-- Format Cards Grid (3 Formats) -->
      <div class="export-grid">
        <!-- CSV Card -->
        <div class="format-card card">
          <div class="card-icon" aria-hidden="true"><app-icon name="file-text" [size]="28"></app-icon></div>
          <h3 class="format-title">Spreadsheet (CSV)</h3>
          <p class="format-desc">Standard tabular format for Excel, Google Sheets, and analytics tools. Includes booth IDs and survey response fields.</p>
          <button
            class="btn-download"
            (click)="download('csv')"
            [disabled]="isExporting() || !exportPurpose.trim()"
          >
            <span>{{ isExporting() ? 'Generating CSV...' : 'Download CSV' }}</span>
          </button>
        </div>

        <!-- JSON Card -->
        <div class="format-card card">
          <div class="card-icon" aria-hidden="true"><app-icon name="database" [size]="28"></app-icon></div>
          <h3 class="format-title">Structured Data (JSON)</h3>
          <p class="format-desc">Comprehensive data package including full survey details, time segments, and verification records.</p>
          <button
            class="btn-download"
            (click)="download('json')"
            [disabled]="isExporting() || !exportPurpose.trim()"
          >
            <span>{{ isExporting() ? 'Generating JSON...' : 'Download JSON' }}</span>
          </button>
        </div>

        <!-- ODK Card -->
        <div class="format-card card">
          <div class="card-icon" aria-hidden="true"><app-icon name="device" [size]="28"></app-icon></div>
          <h3 class="format-title">Survey Form Data (ODK)</h3>
          <p class="format-desc">Standard XForm-compatible format for field data collection platforms and election observation pipelines.</p>
          <button
            class="btn-download"
            (click)="download('odk')"
            [disabled]="isExporting() || !exportPurpose.trim()"
          >
            <span>{{ isExporting() ? 'Generating ODK...' : 'Download ODK' }}</span>
          </button>
        </div>
      </div>

      <!-- Security Hash Verification Box -->
      <div class="manifest-card card" *ngIf="lastExportSha()" role="region" aria-label="Export Security Hash">
        <div class="manifest-header">
          <span class="manifest-icon" aria-hidden="true"><app-icon name="check" [size]="16"></app-icon></span>
          <div>
            <h4 class="manifest-title">File Security Checksum</h4>
            <span class="manifest-sub">Tamper-evident hash generated and saved to the audit log.</span>
          </div>
        </div>
        <div class="sha-box">
          <span class="sha-label">SHA-256 Checksum:</span>
          <code class="sha-code">{{ lastExportSha() }}</code>
        </div>
      </div>

      <!-- Checksum Verifier Tool Card -->
      <div class="verifier-card card">
        <h3 class="verifier-title">File Integrity Verifier</h3>
        <p class="verifier-desc">Select any previously exported file to independently calculate and verify its security checksum.</p>
        <div class="verifier-row">
          <input
            type="file"
            class="file-input"
            (change)="onFileVerify($event)"
            aria-label="Upload exported file to calculate hash"
          />
          <div *ngIf="computedFileSha()" class="verify-result">
            <span>Computed Checksum: <code>{{ computedFileSha() }}</code></span>
            <span
              class="match-badge"
              [class.matched]="computedFileSha() === lastExportSha()"
            >
              <app-icon [name]="computedFileSha() === lastExportSha() ? 'check' : 'alert-circle'" [size]="12"></app-icon>
              <span>{{ computedFileSha() === lastExportSha() ? 'Checksum Verified' : 'Independent Checksum' }}</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .export-page {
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

    .card {
      background: var(--surface-card);
      border: 1px solid var(--surface-border);
      border-radius: var(--radius-card);
      padding: var(--space-4);
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.2);
    }

    .filter-grid {
      display: grid;
      grid-template-columns: 2fr 1fr 1fr;
      gap: 16px;
      align-items: center;
    }
    @media (max-width: 900px) {
      .filter-grid { grid-template-columns: 1fr; }
    }

    .filter-group { display: flex; flex-direction: column; gap: 4px; }
    .filter-group label { font-size: 11px; font-weight: 700; color: var(--text-secondary); text-transform: uppercase; }
    .required-star { color: var(--danger); }

    .input-control {
      padding: 8px 12px;
      border: 1px solid var(--surface-border);
      border-radius: var(--radius-control);
      background: var(--surface-subtle);
      color: var(--text-primary);
      font-size: 12px;
      outline: none;
      transition: border-color var(--motion-fast);
    }
    .input-control:focus {
      border-color: var(--brand-primary);
    }

    .checkbox-group { justify-content: center; }
    .checkbox-label {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 12px;
      font-weight: 600;
      color: var(--text-secondary);
      cursor: pointer;
    }

    .export-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: var(--space-4);
    }
    @media (max-width: 900px) {
      .export-grid { grid-template-columns: 1fr; }
    }

    .format-card {
      display: flex;
      flex-direction: column;
      text-align: center;
      align-items: center;
      padding: var(--space-6) var(--space-4);
      transition: transform 180ms ease, box-shadow 180ms ease;
    }

    .format-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 16px rgba(0, 0, 0, 0.25);
    }

    .card-icon {
      font-size: 32px;
      color: var(--brand-primary);
      margin-bottom: 8px;
    }

    .format-title {
      margin: 0 0 6px 0;
      font-size: 16px;
      color: var(--text-primary);
      font-weight: 700;
    }

    .format-desc {
      font-size: 12px;
      color: var(--text-secondary);
      margin: 0 0 18px 0;
      flex: 1;
      line-height: 1.4;
    }

    .btn-download {
      background: var(--brand-primary);
      color: var(--text-inverse);
      border: none;
      padding: 10px 18px;
      border-radius: var(--radius-pill);
      font-weight: 700;
      font-size: 12px;
      cursor: pointer;
      width: 100%;
      transition: all var(--motion-fast);
      box-shadow: 0 2px 4px rgba(13, 148, 136, 0.2);
    }

    .btn-download:hover:not(:disabled) {
      background: var(--brand-primary-hover);
      transform: translateY(-1px);
    }

    .btn-download:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .manifest-card {
      background: rgba(16, 185, 129, 0.08);
      border: 1px solid var(--success);
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .manifest-header { display: flex; align-items: center; gap: 10px; }
    .manifest-icon {
      font-size: 18px;
      font-weight: 800;
      color: var(--success);
    }
    .manifest-title { margin: 0; font-size: 13px; font-weight: 700; color: var(--success); }
    .manifest-sub { font-size: 11px; color: var(--text-muted); }

    .sha-box {
      background: var(--surface-card);
      border: 1px solid var(--surface-border);
      padding: 8px 12px;
      border-radius: var(--radius-control);
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 12px;
      overflow-x: auto;
    }

    .sha-label { font-weight: 700; color: var(--text-muted); font-size: 11px; }
    .sha-code { font-family: monospace; font-size: 12px; color: var(--brand-primary); font-weight: 700; }

    .verifier-card { display: flex; flex-direction: column; gap: 8px; }
    .verifier-title { margin: 0; font-size: 14px; font-weight: 700; color: var(--text-primary); }
    .verifier-desc { margin: 0; font-size: 12px; color: var(--text-secondary); }
    .verifier-row { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; margin-top: 6px; }
    .file-input { font-size: 12px; color: var(--text-secondary); }
    .verify-result { display: flex; align-items: center; gap: 10px; font-size: 12px; }
    .verify-result code { font-family: monospace; font-weight: 700; }

    .match-badge {
      font-size: 11px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: var(--radius-pill);
      background: var(--surface-subtle);
      color: var(--text-secondary);
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .match-badge.matched {
      background: var(--success-bg);
      color: var(--success);
      border: 1px solid var(--success);
    }
  `]
})
export class ExportCenterComponent {
  private readonly client = inject(ApiClientService);
  private readonly toast = inject(ToastService);

  lastExportSha = signal<string | null>(null);
  computedFileSha = signal<string | null>(null);
  isExporting = signal(false);

  exportPurpose = 'Survey sample verification and research';
  selectedArea = 'all';
  isRedacted = true;

  download(format: string): void {
    if (!this.exportPurpose.trim()) {
      this.toast.warning('Mandatory Field Required', 'Please provide an export purpose.');
      return;
    }

    this.isExporting.set(true);
    this.client.exportData('camp-alpha-1', format).subscribe({
      next: res => {
        this.isExporting.set(false);
        this.lastExportSha.set(res.sha256);

        // Initiate browser file download
        const blob = new Blob([res.body], {
          type: format === 'csv' ? 'text/csv' : 'application/json'
        });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `survey_export_camp_alpha_1_${Date.now()}.${format === 'csv' ? 'csv' : 'json'}`;
        a.click();
        window.URL.revokeObjectURL(url);

        this.toast.success(
          'Export Downloaded Successfully',
          `Format: ${format.toUpperCase()}. Checksum signed and saved.`
        );
      },
      error: err => {
        this.isExporting.set(false);
        this.toast.error('Export Request Failed: ' + (err?.message || 'Error'));
      }
    });
  }

  async onFileVerify(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const file = input.files[0];
    const arrayBuffer = await file.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

    this.computedFileSha.set(hashHex);
  }
}
