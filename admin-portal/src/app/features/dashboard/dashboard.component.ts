import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiClientService } from '../../core/api/api-client.service';
import { AccuracyMetrics, SamplingAnalysis } from '../../core/api/api.models';
import { KpiCardComponent } from '../../shared/components/kpi-card/kpi-card.component';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { ToastService } from '../../core/services/toast.service';

interface DisplayBooth {
  booth: string;
  stats: {
    target_quota: number;
    achieved_surveys: number;
    achievement_percent: number;
    weight: number;
  };
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, KpiCardComponent, PaginationComponent, IconComponent],
  template: `
    <div class="dashboard-container">
      <!-- Header Row (Clean, No Subtitles) -->
      <div class="header-row">
        <div>
          <h1 class="page-title">Executive Dashboard</h1>
        </div>

        <div class="action-group">
          <span class="last-updated" *ngIf="lastUpdated()">
            Updated: {{ lastUpdated() }}
          </span>
          <button class="btn-refresh" (click)="loadData()" [disabled]="isLoading()">
            <span *ngIf="isLoading()" class="spinner" aria-hidden="true"></span>
            <app-icon *ngIf="!isLoading()" name="refresh" [size]="14"></app-icon>
            <span>{{ isLoading() ? 'Refreshing...' : 'Refresh Metrics' }}</span>
          </button>
        </div>
      </div>

      <!-- Clean KPI Cards Ribbon (Labels & NA Values Only, No Subtitles) -->
      <div class="kpi-grid">
        <app-kpi-card
          label="Total Surveys Collected"
          value="NA"
        ></app-kpi-card>

        <app-kpi-card
          label="Survey Accuracy Margin"
          value="NA"
        ></app-kpi-card>

        <app-kpi-card
          label="Voice AI Speech Accuracy"
          value="NA"
        ></app-kpi-card>

        <app-kpi-card
          label="Average Response Time"
          value="NA"
        ></app-kpi-card>
      </div>

      <!-- Two-Column Main Content Grid -->
      <div class="dashboard-grid">
        <!-- Left Panel: Polling Booth Quotas & Coverage -->
        <section class="card" aria-labelledby="booth-heading">
          <div class="card-header">
            <div>
              <h2 id="booth-heading" class="card-title">Polling Booth Quotas &amp; Progress</h2>
            </div>
            <div class="booth-search">
              <input
                type="text"
                class="search-input"
                [(ngModel)]="boothFilter"
                (ngModelChange)="boothPage.set(1)"
                placeholder="Search booth or location..."
                aria-label="Search booth or location"
              />
            </div>
          </div>

          <div class="table-container">
            <table class="data-table" role="table">
              <thead>
                <tr>
                  <th scope="col">Polling Booth Location</th>
                  <th scope="col">Surveys Collected / Target</th>
                  <th scope="col">Quota Progress</th>
                  <th scope="col">Sample Balance</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let item of pagedBooths()">
                  <td>
                    <div class="booth-cell">
                      <app-icon name="pin" [size]="13" class="pin-icon"></app-icon>
                      <strong>{{ item.booth }}</strong>
                    </div>
                  </td>
                  <td>{{ item.stats.achieved_surveys }} / {{ item.stats.target_quota }} surveys</td>
                  <td>
                    <div class="meter-wrapper">
                      <div class="meter-bar">
                        <div
                          class="meter-fill"
                          [style.width.%]="item.stats.achievement_percent"
                          [class.meter-full]="item.stats.achievement_percent >= 100"
                          [class.meter-mid]="item.stats.achievement_percent >= 60 && item.stats.achievement_percent < 100"
                          [class.meter-low]="item.stats.achievement_percent < 60"
                        ></div>
                      </div>
                      <span class="meter-label">{{ item.stats.achievement_percent }}%</span>
                    </div>
                  </td>
                  <td>
                    <span
                      class="weight-chip"
                      [class.weight-balanced]="item.stats.weight >= 0.95 && item.stats.weight <= 1.05"
                      [class.weight-under]="item.stats.weight > 1.05"
                      [class.weight-over]="item.stats.weight < 0.95"
                    >
                      {{ item.stats.weight }}x
                      <span class="weight-note">
                        ({{ item.stats.weight > 1.05 ? 'Under-sampled' : item.stats.weight < 0.95 ? 'Over-sampled' : 'Balanced' }})
                      </span>
                    </span>
                  </td>
                </tr>

                <tr *ngIf="pagedBooths().length === 0">
                  <td colspan="4" class="empty-row">
                    <span>No polling booth records found.</span>
                  </td>
                </tr>
              </tbody>
            </table>

            <!-- Table Pagination -->
            <app-pagination
              *ngIf="filteredBooths().length > boothPageSize"
              [currentPage]="boothPage()"
              [pageSize]="boothPageSize"
              [totalItems]="filteredBooths().length"
              (pageChange)="boothPage.set($event)"
            ></app-pagination>
          </div>
        </section>

        <!-- Right Panel: Voice AI Recognition Accuracy -->
        <section class="card" aria-labelledby="accuracy-heading">
          <div class="card-header">
            <div>
              <h2 id="accuracy-heading" class="card-title">Voice AI Recognition Accuracy</h2>
            </div>
            <div class="view-segmented-control" role="group" aria-label="Benchmark view format">
              <button
                type="button"
                class="segment-btn"
                [class.active]="!showTableView()"
                (click)="showTableView.set(false)"
              >
                <app-icon name="density" [size]="12"></app-icon>
                <span>Accuracy Bars</span>
              </button>
              <button
                type="button"
                class="segment-btn"
                [class.active]="showTableView()"
                (click)="showTableView.set(true)"
              >
                <app-icon name="dashboard" [size]="12"></app-icon>
                <span>Detailed Table</span>
              </button>
            </div>
          </div>

          <!-- Visual Bars View -->
          <div *ngIf="!showTableView()" class="wer-bars-panel">
            <div class="wer-row">
              <div class="lang-info">
                <span class="lang-tag" lang="mr">Marathi (मराठी)</span>
                <span class="lang-status-pill status-optimal">{{ getLangAccuracy('marathi') }}</span>
              </div>
              <div class="wer-bar-track">
                <div class="wer-bar-fill fill-green" [style.width.%]="getLangWidth('marathi')"></div>
              </div>
              <span class="wer-val">{{ getLangWer('marathi') }}</span>
            </div>

            <div class="wer-row">
              <div class="lang-info">
                <span class="lang-tag" lang="hi">Hindi (हिंदी)</span>
                <span class="lang-status-pill status-optimal">{{ getLangAccuracy('hindi') }}</span>
              </div>
              <div class="wer-bar-track">
                <div class="wer-bar-fill fill-green" [style.width.%]="getLangWidth('hindi')"></div>
              </div>
              <span class="wer-val">{{ getLangWer('hindi') }}</span>
            </div>

            <div class="wer-row">
              <div class="lang-info">
                <span class="lang-tag">English (Indian Accent)</span>
                <span class="lang-status-pill status-high">{{ getLangAccuracy('english') }}</span>
              </div>
              <div class="wer-bar-track">
                <div class="wer-bar-fill fill-cyan" [style.width.%]="getLangWidth('english')"></div>
              </div>
              <span class="wer-val">{{ getLangWer('english') }}</span>
            </div>

            <div class="wer-row">
              <div class="lang-info">
                <span class="lang-tag">Mixed Indic / Hinglish</span>
                <span class="lang-status-pill status-good">{{ getLangAccuracy('mixed_indic') }}</span>
              </div>
              <div class="wer-bar-track">
                <div class="wer-bar-fill fill-amber" [style.width.%]="getLangWidth('mixed_indic')"></div>
              </div>
              <span class="wer-val">{{ getLangWer('mixed_indic') }}</span>
            </div>
          </div>

          <!-- Detailed Table View -->
          <div *ngIf="showTableView()" class="table-container">
            <table class="data-table" role="table">
              <thead>
                <tr>
                  <th scope="col">Language / Dialect</th>
                  <th scope="col">Speech Accuracy</th>
                  <th scope="col">Word Error Rate</th>
                  <th scope="col">Field Status</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td lang="mr"><strong>Marathi (मराठी)</strong></td>
                  <td><span class="text-emerald">{{ getLangAccuracy('marathi') }}</span></td>
                  <td>{{ getLangWer('marathi') }}</td>
                  <td><span class="lang-status-pill status-optimal">Optimal</span></td>
                </tr>
                <tr>
                  <td lang="hi"><strong>Hindi (हिंदी)</strong></td>
                  <td><span class="text-emerald">{{ getLangAccuracy('hindi') }}</span></td>
                  <td>{{ getLangWer('hindi') }}</td>
                  <td><span class="lang-status-pill status-optimal">Optimal</span></td>
                </tr>
                <tr>
                  <td><strong>English (Indian Accent)</strong></td>
                  <td><span class="text-cyan">{{ getLangAccuracy('english') }}</span></td>
                  <td>{{ getLangWer('english') }}</td>
                  <td><span class="lang-status-pill status-high">High Precision</span></td>
                </tr>
                <tr>
                  <td><strong>Mixed Indic / Hinglish</strong></td>
                  <td><span class="text-amber">{{ getLangAccuracy('mixed_indic') }}</span></td>
                  <td>{{ getLangWer('mixed_indic') }}</td>
                  <td><span class="lang-status-pill status-good">Good Quality</span></td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- System Response Speed Grid -->
          <div class="latency-box">
            <span class="latency-heading">SYSTEM RESPONSE SPEED</span>
            <div class="latency-items">
              <div class="lat-col">
                <span class="lat-label">Typical Speed</span>
                <span class="lat-value">{{ getLatencyValue('p50') }}</span>
                <span class="lat-sub">Fast P50</span>
              </div>
              <div class="lat-col">
                <span class="lat-label">90% of Surveys</span>
                <span class="lat-value">{{ getLatencyValue('p90') }}</span>
                <span class="lat-sub">P90</span>
              </div>
              <div class="lat-col">
                <span class="lat-label">Peak Field Load</span>
                <span class="lat-value">{{ getLatencyValue('p95') }}</span>
                <span class="lat-sub">Under 1s</span>
              </div>
              <div class="lat-col">
                <span class="lat-label">Max Response</span>
                <span class="lat-value">{{ getLatencyValue('p99') }}</span>
                <span class="lat-sub">P99</span>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  `,
  styles: [`
    .dashboard-container {
      padding: var(--space-6, 24px);
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .header-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
    }

    .page-title {
      margin: 0;
      font-size: 22px;
      font-weight: 800;
      color: var(--text-primary, #0f172a);
      letter-spacing: -0.3px;
    }

    .action-group {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .last-updated {
      font-size: 11.5px;
      color: var(--text-muted, #64748b);
      font-family: monospace;
    }

    .btn-refresh {
      background: var(--brand-primary, #0f766e);
      color: white;
      border: none;
      padding: 7px 14px;
      border-radius: var(--radius-control, 8px);
      font-size: 12.5px;
      font-weight: 700;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 6px;
      transition: background 0.15s ease, transform 0.15s ease;
    }

    .btn-refresh:hover:not(:disabled) {
      background: var(--brand-primary-hover, #115e59);
      transform: translateY(-1px);
    }

    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 16px;
    }

    @media (max-width: 1080px) {
      .kpi-grid {
        grid-template-columns: repeat(2, 1fr);
      }
    }

    @media (max-width: 600px) {
      .kpi-grid {
        grid-template-columns: 1fr;
      }
    }

    .dashboard-grid {
      display: grid;
      grid-template-columns: 1.05fr 0.95fr;
      gap: 20px;
    }

    @media (max-width: 1080px) {
      .dashboard-grid {
        grid-template-columns: 1fr;
      }
    }

    .card {
      background: var(--surface-card, #ffffff);
      border: 1px solid var(--surface-border, #e2e8f0);
      border-radius: var(--radius-card, 16px);
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 16px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
    }

    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }

    .card-title {
      margin: 0;
      font-size: 16px;
      font-weight: 800;
      color: var(--text-primary, #0f172a);
      letter-spacing: -0.2px;
    }

    .search-input {
      padding: 6px 12px;
      border: 1px solid var(--surface-border, #cbd5e1);
      border-radius: var(--radius-control, 8px);
      font-size: 12.5px;
      background: var(--surface-canvas, #f8fafc);
      color: var(--text-primary, #0f172a);
      outline: none;
      min-width: 200px;
      transition: border-color 0.15s ease;
    }

    .search-input:focus {
      border-color: var(--brand-primary, #0f766e);
      background: #ffffff;
      box-shadow: 0 0 0 3px rgba(15, 118, 110, 0.12);
    }

    .booth-cell {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .pin-icon {
      color: var(--brand-primary, #0f766e);
    }

    .view-segmented-control {
      display: inline-flex;
      align-items: center;
      background: var(--surface-subtle, #f1f5f9);
      border: 1px solid var(--surface-border, #e2e8f0);
      border-radius: var(--radius-control, 8px);
      padding: 2px;
      gap: 2px;
    }

    .segment-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: transparent;
      border: none;
      color: var(--text-secondary, #475569);
      padding: 5px 12px;
      border-radius: 6px;
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.18s ease;
    }

    .segment-btn.active {
      background: var(--brand-primary, #0f766e);
      color: #ffffff;
      font-weight: 700;
      box-shadow: 0 2px 4px rgba(15, 118, 110, 0.25);
    }

    .table-container {
      overflow-x: auto;
    }

    .data-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12.5px;
    }

    .data-table th {
      text-align: left;
      padding: 10px 12px;
      border-bottom: 2px solid var(--surface-border, #e2e8f0);
      color: var(--text-muted, #64748b);
      font-size: 11.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.3px;
    }

    .data-table td {
      padding: 12px;
      border-bottom: 1px solid var(--surface-border, #f1f5f9);
      vertical-align: middle;
      color: var(--text-primary, #0f172a);
    }

    .empty-row {
      text-align: center;
      padding: 24px !important;
      color: var(--text-muted, #64748b);
      font-style: italic;
    }

    .meter-wrapper {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .meter-bar {
      flex: 1;
      height: 7px;
      background: var(--surface-subtle, #e2e8f0);
      border-radius: 4px;
      overflow: hidden;
      min-width: 60px;
    }

    .meter-fill {
      height: 100%;
      border-radius: 4px;
      transition: width 0.5s ease;
    }

    .meter-full { background: #10b981; }
    .meter-mid { background: #0d9488; }
    .meter-low { background: #f59e0b; }

    .meter-label {
      font-size: 11px;
      font-weight: 700;
      min-width: 34px;
      color: var(--text-primary, #0f172a);
    }

    .weight-chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 3px 8px;
      border-radius: 6px;
      font-size: 11px;
      font-weight: 700;
    }

    .weight-balanced {
      background: #ecfdf5;
      color: #047857;
      border: 1px solid #a7f3d0;
    }

    .weight-under {
      background: #fefce8;
      color: #a16207;
      border: 1px solid #fef08a;
    }

    .weight-over {
      background: #f1f5f9;
      color: #475569;
      border: 1px solid #cbd5e1;
    }

    .weight-note {
      font-size: 10px;
      font-weight: 500;
    }

    .wer-bars-panel {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .wer-row {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .lang-info {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .lang-tag {
      font-size: 13px;
      font-weight: 700;
      color: var(--text-primary, #0f172a);
    }

    .lang-status-pill {
      font-size: 10.5px;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 9999px;
    }

    .status-optimal {
      background: #ecfdf5;
      color: #047857;
      border: 1px solid #a7f3d0;
    }

    .status-high {
      background: #f0fdfa;
      color: #0f766e;
      border: 1px solid #99f6e4;
    }

    .status-good {
      background: #eff6ff;
      color: #1d4ed8;
      border: 1px solid #bfdbfe;
    }

    .wer-bar-track {
      width: 100%;
      height: 9px;
      background: var(--surface-subtle, #f1f5f9);
      border-radius: 5px;
      overflow: hidden;
    }

    .wer-bar-fill {
      height: 100%;
      border-radius: 5px;
      transition: width 0.6s ease;
    }

    .fill-green { background: linear-gradient(90deg, #10b981 0%, #059669 100%); }
    .fill-cyan { background: linear-gradient(90deg, #06b6d4 0%, #0284c7 100%); }
    .fill-amber { background: linear-gradient(90deg, #3b82f6 0%, #6366f1 100%); }

    .wer-val {
      font-size: 10.5px;
      font-weight: 600;
      color: var(--text-muted, #64748b);
      text-align: right;
    }

    .text-emerald { color: #059669; font-weight: 700; }
    .text-cyan { color: #0284c7; font-weight: 700; }
    .text-amber { color: #2563eb; font-weight: 700; }

    .latency-box {
      background: var(--surface-subtle, #f8fafc);
      border: 1px solid var(--surface-border, #e2e8f0);
      border-radius: 12px;
      padding: 14px;
      margin-top: 8px;
    }

    .latency-heading {
      display: block;
      font-size: 10.5px;
      font-weight: 800;
      color: var(--text-muted, #64748b);
      letter-spacing: 0.5px;
      margin-bottom: 10px;
      text-align: center;
    }

    .latency-items {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 8px;
      text-align: center;
    }

    .lat-col {
      background: #ffffff;
      border: 1px solid var(--surface-border, #e2e8f0);
      padding: 8px 6px;
      border-radius: 8px;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .lat-label {
      font-size: 10px;
      font-weight: 700;
      color: var(--text-muted, #64748b);
    }

    .lat-value {
      font-size: 15px;
      font-weight: 800;
      color: var(--brand-primary, #0f766e);
    }

    .lat-sub {
      font-size: 9.5px;
      color: var(--text-muted, #94a3b8);
    }

    .spinner {
      width: 12px;
      height: 12px;
      border: 2px solid #ffffff;
      border-top-color: transparent;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  `]
})
export class DashboardComponent implements OnInit {
  private readonly client = inject(ApiClientService);
  private readonly toast = inject(ToastService);

  accuracy = signal<AccuracyMetrics | null>(null);
  sampling = signal<SamplingAnalysis | null>(null);
  isLoading = signal(false);
  lastUpdated = signal<string | null>(null);
  boothFilter = '';
  showTableView = signal(false);

  boothPage = signal(1);
  boothPageSize = 10;

  filteredBooths = computed(() => {
    const s = this.sampling();
    if (!s || !s.booth_stats || Object.keys(s.booth_stats).length === 0) {
      return [];
    }
    const list: DisplayBooth[] = Object.entries(s.booth_stats).map(([booth, stats]) => ({
      booth,
      stats: {
        target_quota: stats.target_quota || 0,
        achieved_surveys: stats.achieved_surveys || 0,
        achievement_percent: stats.achievement_percent || (stats.target_quota ? Math.round(((stats.achieved_surveys || 0) / stats.target_quota) * 100) : 0),
        weight: stats.weight !== undefined ? stats.weight : 1.0,
      }
    }));

    if (!this.boothFilter.trim()) return list;
    const filter = this.boothFilter.toLowerCase();
    return list.filter(item => item.booth.toLowerCase().includes(filter));
  });

  pagedBooths = computed(() => {
    const list = this.filteredBooths();
    const start = (this.boothPage() - 1) * this.boothPageSize;
    return list.slice(start, start + this.boothPageSize);
  });

  getLangAccuracy(lang: 'marathi' | 'hindi' | 'english' | 'mixed_indic'): string {
    const wer = this.accuracy()?.transcription?.benchmark_wer?.[lang];
    if (wer !== undefined && wer !== null) {
      return ((1 - wer) * 100).toFixed(1) + '% Accuracy';
    }
    return 'NA';
  }

  getLangWer(lang: 'marathi' | 'hindi' | 'english' | 'mixed_indic'): string {
    const wer = this.accuracy()?.transcription?.benchmark_wer?.[lang];
    if (wer !== undefined && wer !== null) {
      return (wer * 100).toFixed(1) + '% WER';
    }
    return 'NA';
  }

  getLangWidth(lang: 'marathi' | 'hindi' | 'english' | 'mixed_indic'): number {
    const wer = this.accuracy()?.transcription?.benchmark_wer?.[lang];
    if (wer !== undefined && wer !== null) {
      return Math.max(0, Math.min(100, Math.round((1 - wer) * 100)));
    }
    return 0;
  }

  getLatencyValue(p: 'p50' | 'p90' | 'p95' | 'p99'): string {
    const val = this.accuracy()?.latency_percentiles_ms?.[p];
    if (val !== undefined && val !== null) {
      return `${val} ms`;
    }
    return 'NA';
  }

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.isLoading.set(true);
    this.client.getAccuracyMetrics().subscribe({
      next: data => {
        this.accuracy.set(data);
        this.isLoading.set(false);
        this.lastUpdated.set(new Date().toLocaleTimeString('en-IN', { hour12: false }) + ' IST');
      },
      error: () => {
        this.isLoading.set(false);
      }
    });

    this.client.getSamplingAnalysis('camp-alpha-1').subscribe({
      next: data => this.sampling.set(data),
      error: () => {
        this.sampling.set(null);
      }
    });
  }
}
