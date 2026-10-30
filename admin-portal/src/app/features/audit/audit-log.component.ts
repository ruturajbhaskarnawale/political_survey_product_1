import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiClientService } from '../../core/api/api-client.service';
import { AuditLogItem } from '../../core/api/api.models';
import { DialogComponent } from '../../shared/components/dialog/dialog.component';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-audit-log',
  standalone: true,
  imports: [CommonModule, FormsModule, DialogComponent, PaginationComponent, IconComponent],
  template: `
    <div class="audit-log-page">
      <!-- Page Header -->
      <header class="page-header">
        <div>
          <h1 class="page-title">Activity & Security Audit Log</h1>
        </div>
        <div class="header-badges">
          <button class="btn-primary" (click)="exportAuditTrail()">
            <app-icon name="download" [size]="14"></app-icon>
            <span>Export Audit Log</span>
          </button>
        </div>
      </header>

      <!-- KPI Summary Cards -->
      <section class="kpi-grid" aria-label="Audit Log Metrics">
        <div class="kpi-card">
          <span class="kpi-label">Total Logged Events</span>
          <span class="kpi-value">NA</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Review Actions</span>
          <span class="kpi-value">NA</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Data Exports</span>
          <span class="kpi-value">NA</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Security & Purge Events</span>
          <span class="kpi-value">NA</span>
        </div>
      </section>

      <!-- Filter Controls Bar -->
      <section class="filter-card" aria-label="Audit Log Filters">
        <div class="filter-row">
          <div class="filter-item">
            <label for="filterAction">Filter by Activity</label>
            <select id="filterAction" [(ngModel)]="filterAction" (change)="loadLogs()">
              <option value="">All Activities</option>
              <option value="CLASSIFICATION_CORRECTION">Classification Review</option>
              <option value="EXPORT_GENERATED">Data Export</option>
              <option value="RAW_AUDIO_STREAM_ACCESSED">Audio Played</option>
              <option value="BLACKOUT_ACTIVATED">Silent Period Change</option>
              <option value="DPDP_DATA_PURGED">Data Purge</option>
            </select>
          </div>

          <div class="filter-item flex-grow">
            <label for="searchActor">Search User or Record ID</label>
            <input
              id="searchActor"
              type="search"
              [(ngModel)]="searchActor"
              placeholder="Search by name, survey ID, or network address..."
              class="input-search"
            />
          </div>

          <div class="filter-item align-end">
            <button class="btn-secondary" (click)="loadLogs()">
              <app-icon name="refresh" [size]="14"></app-icon>
              <span>Apply Filters</span>
            </button>
          </div>
        </div>
      </section>

      <!-- Audit Logs Table -->
      <main class="table-card" role="region" aria-label="Audit Log Items">
        <table class="audit-table" aria-label="Audit Records">
          <thead>
            <tr>
              <th scope="col">Date & Time</th>
              <th scope="col">User / Agent</th>
              <th scope="col">Activity Type</th>
              <th scope="col">Record Type</th>
              <th scope="col">Reference ID</th>
              <th scope="col">Network Address</th>
              <th scope="col" class="text-right">Details</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let item of filteredItems()">
              <td class="font-mono text-nowrap">{{ item.created_at | date:'dd-MMM-yy HH:mm:ss':'IST' }}</td>
              <td>
                <div class="actor-info">
                  <span class="actor-name font-bold">{{ item.actor_name }}</span>
                  <span class="actor-id font-mono">{{ item.actor_id }}</span>
                </div>
              </td>
              <td>
                <span class="action-tag" [attr.data-action]="item.action">
                  {{ formatAction(item.action) }}
                </span>
              </td>
              <td class="entity-type font-mono">{{ item.target_entity }}</td>
              <td class="font-mono font-bold">{{ item.target_id }}</td>
              <td class="font-mono text-muted">{{ item.ip_address || '10.0.4.12' }}</td>
              <td class="text-right">
                <button
                  class="btn-inspect"
                  (click)="viewDetails(item)"
                  [attr.aria-label]="'View details for ' + item.log_id"
                >
                  <app-icon name="search" [size]="12"></app-icon>
                  <span>View Details</span>
                </button>
              </td>
            </tr>
            <tr *ngIf="filteredItems().length === 0">
              <td colspan="7" class="empty-cell">No audit log records match the current filter.</td>
            </tr>
          </tbody>
        </table>

        <!-- Table Footer / Pagination -->
        <app-pagination
          [currentPage]="currentPage()"
          [pageSize]="pageSize"
          [totalItems]="totalLogs()"
          (pageChange)="changePage($event)"
        ></app-pagination>
      </main>

      <!-- Details Modal Dialog -->
      <app-dialog
        [isOpen]="isDetailsOpen"
        title="Activity Details"
        (closed)="isDetailsOpen = false"
      >
        <div *ngIf="selectedLog" class="payload-dialog-content">
          <div class="dialog-meta-grid">
            <div><span class="d-label">Log ID:</span> <code class="d-val">{{ selectedLog.log_id }}</code></div>
            <div><span class="d-label">Activity:</span> <span class="d-val font-bold">{{ formatAction(selectedLog.action) }}</span></div>
            <div><span class="d-label">User:</span> <span class="d-val">{{ selectedLog.actor_name }} ({{ selectedLog.actor_id }})</span></div>
            <div><span class="d-label">Recorded At:</span> <span class="d-val">{{ selectedLog.created_at | date:'medium':'IST' }}</span></div>
          </div>

          <h3 class="json-header">Event Information:</h3>
          <pre class="json-block"><code>{{ selectedLog.details | json }}</code></pre>
        </div>

        <div dialog-actions class="dialog-actions-row">
          <button class="btn-secondary" (click)="isDetailsOpen = false">Close</button>
        </div>
      </app-dialog>
    </div>
  `,
  styles: [`
    .audit-log-page {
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

    .btn-primary {
      background: var(--brand-primary);
      color: white;
      border: none;
      padding: 6px 14px;
      border-radius: var(--radius-control);
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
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

    .kpi-grid {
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

    .filter-card {
      background: var(--surface-card);
      border: 1px solid var(--surface-border);
      border-radius: var(--radius-card);
      padding: 12px 16px;
    }

    .filter-row {
      display: flex;
      gap: var(--space-3);
      align-items: center;
      flex-wrap: wrap;
    }

    .filter-item { display: flex; flex-direction: column; }
    .filter-item.flex-grow { flex: 1; }
    .filter-item.align-end { justify-content: flex-end; }

    .filter-item label {
      font-size: 11px;
      font-weight: 700;
      color: var(--text-secondary);
      margin-bottom: 4px;
    }

    .filter-item select, .input-search {
      background: var(--surface-canvas);
      border: 1px solid var(--surface-border);
      border-radius: var(--radius-control);
      padding: 6px 10px;
      color: var(--text-primary);
      font-size: 12px;
      outline: none;
    }

    .table-card {
      background: var(--surface-card);
      border: 1px solid var(--surface-border);
      border-radius: var(--radius-card);
      overflow-x: auto;
    }

    .audit-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
    }

    .audit-table th {
      background: var(--surface-subtle);
      color: var(--text-muted);
      font-weight: 700;
      padding: 10px 14px;
      border-bottom: 2px solid var(--surface-border);
      text-align: left;
    }

    .audit-table td {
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
    .text-nowrap { white-space: nowrap; }
    .text-right { text-align: right; }
    .text-muted { color: var(--text-muted); font-size: 11px; }

    .actor-info { display: flex; flex-direction: column; }
    .actor-id { font-size: 11px; color: var(--text-muted); }

    .action-tag {
      font-size: 11px;
      padding: 2px 8px;
      border-radius: var(--radius-full);
      font-weight: 700;
      display: inline-block;
      background: var(--surface-subtle);
      border: 1px solid var(--surface-border);
    }

    .action-tag[data-action*="CORRECTION"] { color: var(--brand-secondary); border-color: var(--brand-secondary); }
    .action-tag[data-action*="EXPORT"] { color: var(--brand-primary); border-color: var(--brand-primary); }
    .action-tag[data-action*="AUDIO"] { color: var(--status-review); border-color: var(--status-review); }
    .action-tag[data-action*="BLACKOUT"] { color: var(--status-offtopic); border-color: var(--status-offtopic); }
    .action-tag[data-action*="PURGED"] { color: var(--status-offtopic); border-color: var(--status-offtopic); }

    .entity-type {
      font-size: 11px;
      color: var(--text-secondary);
    }

    .btn-inspect {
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

    .payload-dialog-content {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .dialog-meta-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      background: var(--surface-subtle);
      padding: 10px 14px;
      border-radius: var(--radius-control);
      font-size: 12px;
    }

    .d-label { color: var(--text-muted); margin-right: 4px; }
    .d-val { font-weight: 600; }
    .json-header { margin: 0; font-size: 12px; font-weight: 700; color: var(--text-secondary); }

    .json-block {
      background: #0f172a;
      color: #38bdf8;
      padding: 12px;
      border-radius: var(--radius-control);
      font-family: monospace;
      font-size: 11px;
      max-height: 250px;
      overflow-y: auto;
      margin: 0;
    }

    .dialog-actions-row {
      display: flex;
      justify-content: flex-end;
    }
  `]
})
export class AuditLogComponent implements OnInit {
  private api = inject(ApiClientService);
  private toast = inject(ToastService);

  isLoading = signal<boolean>(false);
  logs = signal<AuditLogItem[]>([]);
  totalLogs = signal<number>(0);
  currentPage = signal<number>(1);
  pageSize = 25;

  filterAction = '';
  searchActor = '';

  selectedLog: AuditLogItem | null = null;
  isDetailsOpen = false;

  ngOnInit(): void {
    this.loadLogs();
  }

  loadLogs(): void {
    this.isLoading.set(true);
    this.api.getAuditLogs(this.currentPage(), this.pageSize, this.filterAction || undefined).subscribe({
      next: res => {
        this.logs.set(res.items);
        this.totalLogs.set(res.total);
        this.isLoading.set(false);
      },
      error: err => {
        this.toast.error('Failed to load audit logs: ' + err.message);
        this.isLoading.set(false);
      }
    });
  }

  filteredItems(): AuditLogItem[] {
    const q = this.searchActor.toLowerCase().trim();
    if (!q) return this.logs();
    return this.logs().filter(i =>
      i.actor_name.toLowerCase().includes(q) ||
      i.actor_id.toLowerCase().includes(q) ||
      i.target_id.toLowerCase().includes(q) ||
      (i.ip_address && i.ip_address.includes(q))
    );
  }

  formatAction(action: string): string {
    return action.replace(/_/g, ' ');
  }

  changePage(newPage: number): void {
    this.currentPage.set(newPage);
    this.loadLogs();
  }

  viewDetails(item: AuditLogItem): void {
    this.selectedLog = item;
    this.isDetailsOpen = true;
  }

  exportAuditTrail(): void {
    const items = this.logs();
    const csvHeader = 'log_id,timestamp,actor_id,actor_name,action,target_entity,target_id,ip_address\n';
    const csvRows = items.map(i =>
      `"${i.log_id}","${i.created_at}","${i.actor_id}","${i.actor_name}","${i.action}","${i.target_entity}","${i.target_id}","${i.ip_address || ''}"`
    ).join('\n');

    const blob = new Blob([csvHeader + csvRows], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Audit_Log_Export_${new Date().toISOString().substring(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    this.toast.success('Audit trail exported successfully!');
  }
}
