import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiClientService } from '../../core/api/api-client.service';
import { SamplingAnalysis } from '../../core/api/api.models';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { KpiCardComponent } from '../../shared/components/kpi-card/kpi-card.component';
import { ToastService } from '../../core/services/toast.service';

interface BoothRow {
  boothId: string;
  targetQuota: number;
  achievedSurveys: number;
  achievementPercent: number;
  weight: number;
  status: 'under' | 'on_track' | 'saturated';
}

@Component({
  selector: 'app-methodology-center',
  standalone: true,
  imports: [CommonModule, FormsModule, PaginationComponent, IconComponent, KpiCardComponent],
  template: `
    <div class="methodology-page">
      <!-- Clean Page Header (No Subtitles) -->
      <header class="header-row">
        <div>
          <h1 class="page-title">Sampling Methodology</h1>
        </div>
        <div class="action-group">
          <span class="last-updated" *ngIf="lastUpdated()">
            Updated: {{ lastUpdated() }}
          </span>
          <button class="btn-export" (click)="exportMethodologyStatement()">
            <app-icon name="download" [size]="14"></app-icon>
            <span>Export Statement</span>
          </button>
          <button class="btn-refresh" (click)="loadMethodology()" [disabled]="isLoading()">
            <span *ngIf="isLoading()" class="spinner-sm" aria-hidden="true"></span>
            <app-icon *ngIf="!isLoading()" name="refresh" [size]="14"></app-icon>
            <span>{{ isLoading() ? 'Refreshing...' : 'Refresh Quotas' }}</span>
          </button>
        </div>
      </header>

      <!-- Clean KPI Cards Ribbon (Labels Only, NA Values, No Subtitles) -->
      <div class="kpi-grid">
        <app-kpi-card
          label="Total Surveys Achieved"
          value="NA"
        ></app-kpi-card>

        <app-kpi-card
          label="Margin of Error"
          value="NA"
        ></app-kpi-card>

        <app-kpi-card
          label="Sampling Coverage Ratio"
          value="NA"
        ></app-kpi-card>

        <app-kpi-card
          label="Active Polling Booths"
          value="NA"
        ></app-kpi-card>
      </div>

      <!-- Representativeness Warnings Alert Box -->
      <section *ngIf="sampling()?.warnings?.length" class="warnings-card" role="alert" aria-label="Representativeness Warnings">
        <div class="w-header">
          <app-icon name="alert-triangle" [size]="16" class="w-icon"></app-icon>
          <span class="w-title">Sampling Balance Alerts</span>
        </div>
        <ul class="w-list">
          <li *ngFor="let w of sampling()?.warnings">{{ w }}</li>
        </ul>
      </section>

      <!-- Search & Filters -->
      <section class="filter-card">
        <div class="search-input-wrap">
          <label for="boothSearch" class="sr-only">Search Polling Booth</label>
          <input
            id="boothSearch"
            type="search"
            class="input-search"
            placeholder="Search polling booth or ward..."
            [(ngModel)]="searchQuery"
            (ngModelChange)="filterBooths()"
          />
        </div>
        <div class="filter-count">
          Showing {{ filteredBooths.length }} of {{ boothList.length }} polling booths
        </div>
      </section>

      <!-- Booth Quota Table -->
      <main class="table-card" role="region" aria-label="Polling Booth Quotas">
        <table class="quota-table" aria-label="Polling Booth Sampling Weights">
          <thead>
            <tr>
              <th scope="col" (click)="sort('boothId')" class="sortable">Polling Booth</th>
              <th scope="col" (click)="sort('targetQuota')" class="sortable text-right">Target Goal</th>
              <th scope="col" (click)="sort('achievedSurveys')" class="sortable text-right">Surveys Completed</th>
              <th scope="col" (click)="sort('achievementPercent')" class="sortable text-center">Quota Progress</th>
              <th scope="col" (click)="sort('weight')" class="sortable text-right">Statistical Balance</th>
              <th scope="col" class="text-center">Coverage Status</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let b of pagedBooths()">
              <td class="font-mono font-bold">{{ b.boothId }}</td>
              <td class="text-right">{{ b.targetQuota }}</td>
              <td class="text-right font-bold">{{ b.achievedSurveys }}</td>
              <td>
                <div class="progress-cell">
                  <div class="progress-bar-bg">
                    <div
                      class="progress-bar-fill"
                      [style.width.%]="Math.min(100, b.achievementPercent)"
                      [class.under]="b.achievementPercent < 80"
                      [class.good]="b.achievementPercent >= 80"
                    ></div>
                  </div>
                  <span class="progress-text">{{ b.achievementPercent }}%</span>
                </div>
              </td>
              <td class="text-right font-mono">{{ b.weight.toFixed(2) }}x</td>
              <td class="text-center">
                <span
                  class="quota-status-pill"
                  [class.under]="b.status === 'under'"
                  [class.on-track]="b.status === 'on_track'"
                  [class.saturated]="b.status === 'saturated'"
                >
                  <app-icon [name]="b.status === 'under' ? 'alert-triangle' : (b.status === 'saturated' ? 'lock' : 'check')" [size]="12"></app-icon>
                  <span>{{ b.status === 'under' ? 'Under Target' : (b.status === 'saturated' ? 'Target Met' : 'On Track') }}</span>
                </span>
              </td>
            </tr>
            <tr *ngIf="!isLoading && filteredBooths.length === 0">
              <td colspan="6" class="empty-cell">
                <div class="empty-state-box">
                  <app-icon name="search" [size]="24"></app-icon>
                  <span>No polling booth quota data available for this campaign.</span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <!-- Pagination Bar -->
        <app-pagination
          [currentPage]="currentPage()"
          [pageSize]="pageSize"
          [totalItems]="filteredBooths.length"
          (pageChange)="currentPage.set($event)"
        ></app-pagination>
      </main>

      <!-- Methodology Explanation Card -->
      <section class="formula-card" aria-label="Methodology Overview">
        <h3 class="f-title">Representative Sample Balancing</h3>
        <p class="f-desc">
          To ensure every community and ward is fairly represented in overall election projections, survey quotas are monitored across all polling booths.
          Under-sampled areas are balanced during statistical aggregation to prevent geographic sampling bias.
        </p>
      </section>
    </div>
  `,
  styles: [`
    .methodology-page {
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

    .btn-export {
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

    .btn-export:hover {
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

    .warnings-card {
      background: rgba(239, 68, 68, 0.1);
      border: 1px solid var(--danger);
      border-radius: var(--radius-card);
      padding: var(--space-4);
    }

    .w-header {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      color: var(--danger);
      font-weight: 700;
      margin-bottom: var(--space-2);
    }

    .w-list {
      margin: 0;
      padding-left: var(--space-5);
      color: var(--text-primary);
      font-size: var(--font-sm);
    }

    .filter-card {
      background: var(--surface-card);
      border: 1px solid var(--surface-border);
      border-radius: var(--radius-card);
      padding: var(--space-3) var(--space-4);
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: var(--space-3);
    }

    .search-input-wrap {
      flex: 1;
      max-width: 380px;
    }

    .input-search {
      width: 100%;
      background: var(--surface-subtle);
      border: 1px solid var(--surface-border);
      border-radius: var(--radius-pill);
      padding: 8px 16px;
      color: var(--text-primary);
      font-size: var(--font-sm);
      outline: none;
      transition: border-color var(--motion-fast);
    }

    .input-search:focus {
      border-color: var(--brand-primary);
    }

    .filter-count {
      font-size: var(--font-xs);
      color: var(--text-muted);
    }

    .table-card {
      background: var(--surface-card);
      border: 1px solid var(--surface-border);
      border-radius: var(--radius-card);
      overflow: hidden;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.2);
    }

    .quota-table {
      width: 100%;
      border-collapse: collapse;
      font-size: var(--font-sm);
      text-align: left;
    }

    .quota-table th {
      background: var(--surface-subtle);
      color: var(--text-secondary);
      font-weight: 700;
      padding: var(--space-3) var(--space-4);
      border-bottom: 2px solid var(--surface-border);
    }

    .quota-table th.sortable {
      cursor: pointer;
    }

    .quota-table th.sortable:hover {
      color: var(--brand-primary);
    }

    .quota-table td {
      padding: var(--space-3) var(--space-4);
      border-bottom: 1px solid var(--surface-border);
      color: var(--text-primary);
      vertical-align: middle;
    }

    .text-right { text-align: right; }
    .text-center { text-align: center; }
    .font-mono { font-family: monospace; }
    .font-bold { font-weight: 600; }

    .progress-cell {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      justify-content: center;
    }

    .progress-bar-bg {
      width: 80px;
      height: 6px;
      background: var(--surface-subtle);
      border-radius: var(--radius-pill);
      overflow: hidden;
    }

    .progress-bar-fill {
      height: 100%;
      border-radius: var(--radius-pill);
    }
    .progress-bar-fill.under { background: var(--warning); }
    .progress-bar-fill.good { background: var(--success); }

    .progress-text {
      font-size: var(--font-xs);
      font-weight: 600;
      width: 36px;
      text-align: right;
    }

    .quota-status-pill {
      font-size: var(--font-xs);
      font-weight: 600;
      padding: 2px 8px;
      border-radius: var(--radius-pill);
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    .quota-status-pill.under {
      background: var(--warning-bg);
      color: var(--warning);
      border: 1px solid var(--warning);
    }
    .quota-status-pill.on-track {
      background: var(--success-bg);
      color: var(--success);
      border: 1px solid var(--success);
    }
    .quota-status-pill.saturated {
      background: var(--surface-subtle);
      color: var(--brand-primary);
      border: 1px solid var(--brand-primary);
    }

    .empty-cell {
      padding: var(--space-8);
      text-align: center;
      color: var(--text-muted);
    }

    .empty-state-box {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }

    .formula-card {
      background: var(--surface-card);
      border: 1px solid var(--surface-border);
      border-radius: var(--radius-card);
      padding: var(--space-4);
    }

    .f-title {
      margin: 0 0 var(--space-2) 0;
      font-size: var(--font-md);
      font-weight: 700;
      color: var(--text-primary);
    }

    .f-desc {
      margin: 0;
      font-size: var(--font-sm);
      color: var(--text-secondary);
      line-height: 1.5;
    }

    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      border: 0;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  `]
})
export class MethodologyCenterComponent implements OnInit {
  private api = inject(ApiClientService);
  private toast = inject(ToastService);

  readonly Math = Math;

  isLoading = signal<boolean>(false);
  lastUpdated = signal<string>('');
  sampling = signal<SamplingAnalysis | null>(null);
  boothList: BoothRow[] = [];
  filteredBooths: BoothRow[] = [];

  currentPage = signal(1);
  pageSize = 10;
  searchQuery = '';
  sortColumn: keyof BoothRow = 'boothId';
  sortAsc = true;

  pagedBooths(): BoothRow[] {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredBooths.slice(start, start + this.pageSize);
  }

  ngOnInit(): void {
    this.loadMethodology();
  }

  loadMethodology(): void {
    this.isLoading.set(true);
    this.api.getSamplingAnalysis('camp-alpha-1').subscribe({
      next: data => {
        this.sampling.set(data);
        this.boothList = Object.entries(data?.booth_stats || {}).map(([boothId, stat]) => {
          let status: 'under' | 'on_track' | 'saturated' = 'on_track';
          if (stat.achievement_percent < 80) status = 'under';
          else if (stat.achievement_percent >= 100) status = 'saturated';

          return {
            boothId,
            targetQuota: stat.target_quota,
            achievedSurveys: stat.achieved_surveys,
            achievementPercent: Math.round(stat.achievement_percent),
            weight: stat.weight,
            status
          };
        });
        this.filterBooths();
        this.isLoading.set(false);
        this.lastUpdated.set(new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST');
      },
      error: err => {
        this.toast.error('Failed to load sampling analysis: ' + (err?.message || 'Error'));
        this.isLoading.set(false);
        this.lastUpdated.set(new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST');
      }
    });
  }

  filterBooths(): void {
    const q = this.searchQuery.toLowerCase().trim();
    if (!q) {
      this.filteredBooths = [...this.boothList];
    } else {
      this.filteredBooths = this.boothList.filter(b => b.boothId.toLowerCase().includes(q));
    }
    this.applySort();
  }

  sort(col: keyof BoothRow): void {
    if (this.sortColumn === col) {
      this.sortAsc = !this.sortAsc;
    } else {
      this.sortColumn = col;
      this.sortAsc = true;
    }
    this.applySort();
  }

  applySort(): void {
    this.filteredBooths.sort((a, b) => {
      const valA = a[this.sortColumn];
      const valB = b[this.sortColumn];
      if (valA < valB) return this.sortAsc ? -1 : 1;
      if (valA > valB) return this.sortAsc ? 1 : -1;
      return 0;
    });
  }

  exportMethodologyStatement(): void {
    const s = this.sampling();
    if (!s) return;

    const statement = `METHODOLOGY STATEMENT & SAMPLING DISCLOSURE
Campaign ID: ${s.campaign_id}
Generated At: ${new Date().toISOString()} (IST)
Target Sample Size: ${s.target_total}
Achieved Sample Size: ${s.total_surveys}
Margin of Error: ±${s.margin_of_error_percent}% (95% Confidence Interval)
Representativeness Warnings:
${(s.warnings || []).map(w => ' - ' + w).join('\n')}

Booth-Level Sampling Weights Summary:
${this.boothList.map(b => `${b.boothId}: target=${b.targetQuota}, achieved=${b.achievedSurveys} (${b.achievementPercent}%), weight=${b.weight}`).join('\n')}
`;

    const blob = new Blob([statement], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Methodology_Statement_${s.campaign_id}.txt`;
    link.click();
    URL.revokeObjectURL(url);
    this.toast.success('Methodology statement exported successfully!');
  }
}
