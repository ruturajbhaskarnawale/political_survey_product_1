import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import { ThemeService } from '../../core/services/theme.service';
import { ApiClientService } from '../../core/api/api-client.service';
import { UserSessionItem } from '../../core/api/api.models';
import { ToastService } from '../../core/services/toast.service';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { IconComponent } from '../../shared/components/icon/icon.component';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, PaginationComponent, IconComponent],
  template: `
    <div class="settings-page">
      <!-- Page Header -->
      <header class="page-header">
        <div>
          <h1 class="page-title">Profile & Security Settings</h1>
        </div>
      </header>

      <!-- KPI Summary Cards -->
      <section class="kpi-grid" aria-label="Settings Metrics">
        <div class="kpi-card">
          <span class="kpi-label">Active Sessions</span>
          <span class="kpi-value">NA</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Assigned Role</span>
          <span class="kpi-value">NA</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Theme Mode</span>
          <span class="kpi-value">NA</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Interface Density</span>
          <span class="kpi-value">NA</span>
        </div>
      </section>

      <div class="settings-grid">
        <!-- Profile & Tenant Identity Card -->
        <section class="settings-card" aria-label="Profile Details">
          <h2 class="card-title">User & Account Identity</h2>
          <div class="profile-info-list">
            <div class="info-row">
              <span class="info-label">Full Name:</span>
              <span class="info-val font-bold">{{ auth.currentUser()?.full_name || 'N/A' }}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Assigned Role:</span>
              <span class="role-badge">{{ auth.userRole().toUpperCase() }}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Organization ID:</span>
              <span class="info-val font-mono">{{ auth.tenantId() || 'N/A' }}</span>
            </div>
            <div class="info-row">
              <span class="info-label">User ID:</span>
              <span class="info-val font-mono text-muted">{{ auth.currentUser()?.user_id || 'N/A' }}</span>
            </div>
          </div>
        </section>

        <!-- UI & Display Preferences -->
        <section class="settings-card" aria-label="Display Preferences">
          <h2 class="card-title">Display Preferences</h2>
          <div class="pref-items-wrap">
            <div class="pref-row">
              <div>
                <span class="pref-title">Interface Theme</span>
              </div>
              <button class="btn-toggle" (click)="themeService.toggleTheme()">
                <app-icon [name]="themeService.theme() === 'dark' ? 'moon' : 'sun'" [size]="14"></app-icon>
                <span>{{ themeService.theme() === 'dark' ? 'Dark Mode' : 'Light Mode' }}</span>
              </button>
            </div>

            <div class="pref-row">
              <div>
                <span class="pref-title">Information Density</span>
              </div>
              <button class="btn-toggle" (click)="themeService.toggleDensity()">
                <app-icon name="density" [size]="14"></app-icon>
                <span>{{ themeService.density() === 'comfortable' ? 'Comfortable (Default)' : 'Compact' }}</span>
              </button>
            </div>
          </div>
        </section>
      </div>

      <!-- Active Sessions & Security Token Management -->
      <section class="settings-card" aria-label="Active Sessions">
        <div class="sessions-header">
          <div>
            <h2 class="card-title">Active Device Sessions</h2>
          </div>
          <button class="btn-secondary" (click)="loadSessions()" [disabled]="isLoading()">
            <app-icon name="refresh" [size]="14"></app-icon>
            <span>{{ isLoading() ? 'Checking...' : 'Refresh Sessions' }}</span>
          </button>
        </div>

        <table class="sessions-table" aria-label="User Sessions">
          <thead>
            <tr>
              <th scope="col">Session ID</th>
              <th scope="col">Device / Browser</th>
              <th scope="col">Network IP</th>
              <th scope="col">Sign In Time</th>
              <th scope="col">Status</th>
              <th scope="col" class="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let s of pagedSessions()">
              <td class="font-mono font-bold">{{ s.session_id }}</td>
              <td>{{ s.device_info }}</td>
              <td class="font-mono">{{ s.ip_address }}</td>
              <td>{{ s.created_at | date:'medium':'IST' }}</td>
              <td>
                <span *ngIf="s.is_current" class="badge-current">
                  <app-icon name="check" [size]="12"></app-icon>
                  <span>Current Device</span>
                </span>
                <span *ngIf="!s.is_current" class="badge-remote">Active Remote</span>
              </td>
              <td class="text-right">
                <button
                  *ngIf="!s.is_current"
                  class="btn-terminate"
                  (click)="terminate(s.session_id)"
                >
                  Terminate
                </button>
                <span *ngIf="s.is_current" class="text-muted text-xs">Current Session</span>
              </td>
            </tr>
            <tr *ngIf="sessions().length === 0 && !isLoading()">
              <td colspan="6" class="empty-cell">No active device sessions found.</td>
            </tr>
          </tbody>
        </table>

        <!-- Table Pagination -->
        <app-pagination
          [currentPage]="currentPage()"
          [pageSize]="pageSize"
          [totalItems]="sessions().length"
          (pageChange)="currentPage.set($event)"
        ></app-pagination>
      </section>
    </div>
  `,
  styles: [`
    .settings-page {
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

    .settings-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: var(--space-4);
    }
    @media (max-width: 900px) {
      .settings-grid { grid-template-columns: 1fr; }
    }

    .settings-card {
      background: var(--surface-card);
      border: 1px solid var(--surface-border);
      border-radius: var(--radius-card);
      padding: var(--space-4);
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .card-title {
      margin: 0;
      font-size: 15px;
      font-weight: 700;
      color: var(--text-primary);
    }

    .profile-info-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      background: var(--surface-subtle);
      padding: 12px;
      border-radius: var(--radius-control);
    }

    .info-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 12px;
    }

    .info-label { color: var(--text-secondary); }
    .info-val { color: var(--text-primary); }

    .role-badge {
      background: var(--brand-primary);
      color: white;
      font-size: 11px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: var(--radius-sm);
    }

    .pref-items-wrap {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .pref-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 6px 0;
      border-bottom: 1px solid var(--surface-border);
    }

    .pref-row:last-child { border-bottom: none; }
    .pref-title { font-weight: 600; font-size: 13px; color: var(--text-primary); }

    .btn-toggle {
      background: var(--surface-subtle);
      border: 1px solid var(--surface-border);
      color: var(--text-primary);
      padding: 6px 12px;
      border-radius: var(--radius-control);
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .sessions-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .btn-secondary {
      background: var(--surface-subtle);
      border: 1px solid var(--surface-border);
      color: var(--text-secondary);
      padding: 6px 12px;
      border-radius: var(--radius-control);
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .sessions-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
    }

    .sessions-table th {
      background: var(--surface-subtle);
      color: var(--text-muted);
      font-weight: 700;
      padding: 10px 14px;
      border-bottom: 2px solid var(--surface-border);
      text-align: left;
    }

    .sessions-table td {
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
    .text-right { text-align: right; }
    .text-muted { color: var(--text-muted); }
    .text-xs { font-size: 11px; }

    .badge-current {
      color: var(--status-verified);
      font-weight: 700;
      font-size: 11px;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    .badge-remote {
      color: var(--text-secondary);
      font-size: 11px;
    }

    .btn-terminate {
      background: var(--status-offtopic-bg);
      color: var(--status-offtopic);
      border: 1px solid var(--status-offtopic);
      padding: 4px 10px;
      border-radius: var(--radius-control);
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
    }
  `]
})
export class SettingsComponent implements OnInit {
  auth = inject(AuthService);
  themeService = inject(ThemeService);
  private api = inject(ApiClientService);
  private toast = inject(ToastService);

  isLoading = signal<boolean>(false);
  sessions = signal<UserSessionItem[]>([]);

  currentPage = signal(1);
  pageSize = 10;
  pagedSessions = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.sessions().slice(start, start + this.pageSize);
  });

  ngOnInit(): void {
    this.loadSessions();
  }

  loadSessions(): void {
    this.isLoading.set(true);
    this.api.getUserSessions().subscribe({
      next: data => {
        this.sessions.set(data);
        this.isLoading.set(false);
      },
      error: err => {
        this.toast.error('Failed to load user sessions: ' + err.message);
        this.isLoading.set(false);
      }
    });
  }

  terminate(sessionId: string): void {
    this.api.terminateSession(sessionId).subscribe({
      next: () => {
        this.toast.success(`Session ${sessionId} successfully terminated.`);
        this.loadSessions();
      },
      error: err => this.toast.error('Failed to terminate session: ' + err.message)
    });
  }
}
