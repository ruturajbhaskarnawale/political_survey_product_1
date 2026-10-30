import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiClientService } from '../../core/api/api-client.service';
import { SurveyorRosterItem } from '../../core/api/api.models';
import { ToastService } from '../../core/services/toast.service';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { KpiCardComponent } from '../../shared/components/kpi-card/kpi-card.component';

@Component({
  selector: 'app-surveyors-center',
  standalone: true,
  imports: [CommonModule, FormsModule, PaginationComponent, IconComponent, KpiCardComponent],
  template: `
    <div class="surveyors-page">
      <!-- Clean Page Header (No Subtitles) -->
      <header class="header-row">
        <div>
          <h1 class="page-title">Field Surveyors</h1>
        </div>
        <div class="action-group">
          <span class="last-updated" *ngIf="lastUpdated()">
            Updated: {{ lastUpdated() }}
          </span>
          <button class="btn-refresh" (click)="loadSurveyors()" [disabled]="isLoading()">
            <span *ngIf="isLoading()" class="spinner-sm" aria-hidden="true"></span>
            <app-icon *ngIf="!isLoading()" name="refresh" [size]="14"></app-icon>
            <span>{{ isLoading() ? 'Syncing...' : 'Refresh Roster' }}</span>
          </button>
        </div>
      </header>

      <!-- Clean KPI Cards Ribbon (Labels Only, NA Values, No Subtitles) -->
      <div class="kpi-grid">
        <app-kpi-card
          label="Active Field Agents"
          value="NA"
        ></app-kpi-card>

        <app-kpi-card
          label="Flagged For Review"
          value="NA"
        ></app-kpi-card>

        <app-kpi-card
          label="Total Interviews Collected"
          value="NA"
        ></app-kpi-card>

        <app-kpi-card
          label="Assigned Polling Booths"
          value="NA"
        ></app-kpi-card>
      </div>

      <!-- Surveyor Table Card -->
      <main class="table-card" role="region" aria-label="Surveyor Roster">
        <table class="surveyor-table" aria-label="Field Surveyors List">
          <thead>
            <tr>
              <th scope="col">Agent ID</th>
              <th scope="col">Field Agent Name</th>
              <th scope="col">Agent Status</th>
              <th scope="col">Assigned Booths</th>
              <th scope="col" class="text-right">Interviews</th>
              <th scope="col" class="text-right">Quality Flags</th>
              <th scope="col">Bound Device</th>
              <th scope="col">Last Active</th>
              <th scope="col" class="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let s of pagedSurveyors()">
              <td class="font-mono font-bold">{{ s.surveyor_id }}</td>
              <td>
                <div class="surveyor-meta">
                  <span class="name font-bold">{{ s.full_name }}</span>
                  <span class="email">{{ s.email }}</span>
                </div>
              </td>
              <td>
                <span
                  class="status-badge"
                  [class.active]="s.status === 'active'"
                  [class.flagged]="s.status === 'flagged'"
                  [class.suspended]="s.status === 'suspended'"
                >
                  <app-icon [name]="s.status === 'active' ? 'check' : (s.status === 'flagged' ? 'alert-triangle' : 'close')" [size]="12"></app-icon>
                  <span>{{ s.status | uppercase }}</span>
                </span>
              </td>
              <td>
                <div class="booth-tags">
                  <span *ngFor="let b of s.assigned_booths" class="b-tag">{{ b }}</span>
                  <span *ngIf="!s.assigned_booths || s.assigned_booths.length === 0" class="text-muted">None</span>
                </div>
              </td>
              <td class="text-right font-bold">{{ s.total_surveys }}</td>
              <td class="text-right">
                <span
                  class="flag-num font-mono"
                  [class.danger]="s.anomaly_flags > 0"
                >
                  {{ s.anomaly_flags }}
                </span>
              </td>
              <td class="font-mono text-muted">{{ s.device_info || '—' }}</td>
              <td>{{ s.last_active ? (s.last_active | date:'short':'IST') : '—' }}</td>
              <td class="text-right">
                <button
                  *ngIf="s.status === 'active'"
                  class="btn-flag"
                  (click)="toggleStatus(s, 'flagged')"
                >
                  Flag Agent
                </button>
                <button
                  *ngIf="s.status === 'flagged'"
                  class="btn-clear"
                  (click)="toggleStatus(s, 'active')"
                >
                  Clear Flag
                </button>
              </td>
            </tr>
            <tr *ngIf="!isLoading() && surveyors().length === 0">
              <td colspan="9" class="empty-cell">
                <div class="empty-state-box">
                  <app-icon name="user" [size]="24"></app-icon>
                  <span>No field agents found. Enrolled agents assigned to this campaign will appear here.</span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <!-- Table Pagination -->
        <app-pagination
          [currentPage]="currentPage()"
          [pageSize]="pageSize"
          [totalItems]="surveyors().length"
          (pageChange)="currentPage.set($event)"
        ></app-pagination>
      </main>
    </div>
  `,
  styles: [`
    .surveyors-page {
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

    .surveyor-table {
      width: 100%;
      border-collapse: collapse;
      font-size: var(--font-sm);
      text-align: left;
    }

    .surveyor-table th {
      background: var(--surface-subtle);
      color: var(--text-secondary);
      font-weight: 700;
      padding: var(--space-3) var(--space-4);
      border-bottom: 2px solid var(--surface-border);
    }

    .surveyor-table td {
      padding: var(--space-3) var(--space-4);
      border-bottom: 1px solid var(--surface-border);
      color: var(--text-primary);
      vertical-align: middle;
    }

    .surveyor-table tbody tr {
      transition: background var(--motion-fast);
    }

    .surveyor-table tbody tr:hover {
      background: rgba(94, 234, 212, 0.08);
    }

    .font-mono { font-family: monospace; }
    .font-bold { font-weight: 600; }
    .text-right { text-align: right; }
    .text-muted { color: var(--text-muted); font-size: var(--font-xs); }

    .surveyor-meta { display: flex; flex-direction: column; }
    .email { font-size: 11px; color: var(--text-muted); }

    .status-badge {
      font-size: var(--font-xs);
      font-weight: 600;
      padding: 2px 8px;
      border-radius: var(--radius-sm);
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    .status-badge.active { background: var(--success-bg); color: var(--success); border: 1px solid var(--success); }
    .status-badge.flagged { background: var(--warning-bg); color: var(--warning); border: 1px solid var(--warning); }
    .status-badge.suspended { background: var(--danger-bg); color: var(--danger); border: 1px solid var(--danger); }

    .booth-tags { display: flex; flex-wrap: wrap; gap: 4px; }
    .b-tag {
      background: var(--surface-subtle);
      border: 1px solid var(--border-subtle);
      font-size: 11px;
      padding: 1px 6px;
      border-radius: 4px;
      color: var(--text-secondary);
    }

    .flag-num.danger {
      color: var(--danger);
      font-weight: 700;
    }

    .btn-flag {
      background: var(--warning-bg);
      color: var(--warning);
      border: 1px solid var(--warning);
      padding: 4px 8px;
      border-radius: var(--radius-sm);
      font-size: var(--font-xs);
      font-weight: 600;
      cursor: pointer;
    }

    .btn-clear {
      background: var(--success-bg);
      color: var(--success);
      border: 1px solid var(--success);
      padding: 4px 8px;
      border-radius: var(--radius-sm);
      font-size: var(--font-xs);
      font-weight: 600;
      cursor: pointer;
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

    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  `]
})
export class SurveyorsCenterComponent implements OnInit {
  private api = inject(ApiClientService);
  private toast = inject(ToastService);

  isLoading = signal<boolean>(false);
  lastUpdated = signal<string>('');
  surveyors = signal<SurveyorRosterItem[]>([]);

  currentPage = signal(1);
  pageSize = 10;
  pagedSurveyors = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.surveyors().slice(start, start + this.pageSize);
  });

  ngOnInit(): void {
    this.loadSurveyors();
  }

  loadSurveyors(): void {
    this.isLoading.set(true);
    this.api.getSurveyors('camp-alpha-1').subscribe({
      next: data => {
        this.surveyors.set(data || []);
        this.isLoading.set(false);
        this.lastUpdated.set(new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST');
      },
      error: err => {
        this.toast.error('Failed to load surveyors roster: ' + (err?.message || 'Error'));
        this.isLoading.set(false);
        this.lastUpdated.set(new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST');
      }
    });
  }

  activeCount(): number {
    return this.surveyors().filter(s => s.status === 'active').length;
  }

  flaggedCount(): number {
    return this.surveyors().filter(s => s.status === 'flagged').length;
  }

  totalSubmissions(): number {
    return this.surveyors().reduce((acc, s) => acc + s.total_surveys, 0);
  }

  toggleStatus(item: SurveyorRosterItem, newStatus: 'active' | 'flagged'): void {
    item.status = newStatus;
    if (newStatus === 'flagged') {
      this.toast.warning(`Field agent ${item.full_name} flagged for supervisory audit.`);
    } else {
      this.toast.success(`Cleared quality flag for ${item.full_name}.`);
    }
  }
}
