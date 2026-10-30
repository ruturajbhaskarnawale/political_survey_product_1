import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiClientService } from '../../core/api/api-client.service';
import { BlackoutStatus } from '../../core/api/api.models';
import { DialogComponent } from '../../shared/components/dialog/dialog.component';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-governance',
  standalone: true,
  imports: [CommonModule, FormsModule, DialogComponent, PaginationComponent, IconComponent],
  template: `
    <div class="gov-page">
      <div class="header-row">
        <div>
          <h1 class="page-title">Campaign Governance</h1>
        </div>
      </div>

      <!-- KPI Summary Cards -->
      <section class="kpi-grid" aria-label="Governance Metrics">
        <div class="kpi-card">
          <span class="kpi-label">Election Silent Period</span>
          <span class="kpi-value">NA</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Civic Categories</span>
          <span class="kpi-value">NA</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Glossary Terms</span>
          <span class="kpi-value">NA</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Active Guardrails</span>
          <span class="kpi-value">NA</span>
        </div>
      </section>

      <div class="gov-grid">
        <!-- Card 1: Statutory Election Silent Period -->
        <section class="card blackout-card" aria-labelledby="blackout-heading">
          <div class="card-header">
            <div>
              <h2 id="blackout-heading" class="card-title">Election Silent Period</h2>
            </div>
            <span
              class="status-indicator"
              [class.active]="blackout()?.is_active"
              role="status"
            >
              <app-icon [name]="blackout()?.is_active ? 'lock' : 'unlock'" [size]="14"></app-icon>
              <span>{{ blackout()?.is_active ? 'Active (Exports Paused)' : 'Inactive (Exports Open)' }}</span>
            </span>
          </div>

          <div class="blackout-details" *ngIf="blackout()?.blackout_start">
            <div class="detail-row">
              <span class="detail-label">Silent Window Start:</span>
              <span class="detail-val">{{ blackout()?.blackout_start }}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Silent Window End:</span>
              <span class="detail-val">{{ blackout()?.blackout_end }}</span>
            </div>
          </div>

          <div class="card-actions">
            <button
              class="btn-warn"
              (click)="openBlackoutModal()"
              [disabled]="isUpdatingBlackout()"
            >
              Configure Silent Window
            </button>
            <button
              *ngIf="blackout()?.is_active"
              class="btn-clear"
              (click)="clearBlackout()"
              [disabled]="isUpdatingBlackout()"
            >
              Clear Window (Resume Exports)
            </button>
          </div>
        </section>

        <!-- Card 2: Civic Categories -->
        <section class="card" aria-labelledby="taxonomy-heading">
          <div class="card-header">
            <div>
              <h2 id="taxonomy-heading" class="card-title">Civic Topic Categories</h2>
            </div>
            <span class="version-badge">Version: {{ taxonomyVersion() }}</span>
          </div>

          <div class="tag-cloud" role="list" aria-label="Issue taxonomy categories">
            <span *ngFor="let cat of categories()" class="tax-tag" role="listitem">
              <span>{{ cat }}</span>
              <button
                class="btn-remove-tag"
                (click)="removeCategory(cat)"
                [attr.aria-label]="'Remove category ' + cat"
              >
                <app-icon name="close" [size]="10"></app-icon>
              </button>
            </span>
          </div>

          <div class="add-row">
            <input
              type="text"
              class="input-control flex-1"
              [(ngModel)]="newCategory"
              placeholder="Add civic category (e.g. Healthcare Clinics)..."
              (keydown.enter)="addCategory()"
            />
            <button class="btn-primary" (click)="addCategory()" [disabled]="!newCategory.trim()">
              <app-icon name="plus" [size]="14"></app-icon>
              <span>Add Category</span>
            </button>
          </div>
        </section>

        <!-- Card 3: Vernacular Glossary -->
        <section class="card wide-card" aria-labelledby="glossary-heading">
          <div class="card-header">
            <div>
              <h2 id="glossary-heading" class="card-title">Campaign Glossary & Local Terms</h2>
            </div>
            <div class="glossary-tools">
              <input
                type="text"
                class="input-control search-input"
                [(ngModel)]="glossaryFilter"
                placeholder="Search terms..."
                (ngModelChange)="glossaryPage.set(1)"
              />
              <button class="btn-secondary" (click)="exportGlossaryJson()">
                <app-icon name="download" [size]="14"></app-icon>
                <span>Export Data</span>
              </button>
            </div>
          </div>

          <div class="table-container">
            <table class="glossary-table" role="table">
              <thead>
                <tr>
                  <th scope="col" style="width: 240px;">Term / Scheme</th>
                  <th scope="col">Meaning / Context</th>
                  <th scope="col" style="width: 100px;">Action</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let term of pagedGlossary()">
                  <td><strong lang="mr">{{ term.key }}</strong></td>
                  <td>{{ term.value }}</td>
                  <td>
                    <button class="btn-delete" (click)="deleteGlossaryTerm(term.key)" aria-label="Delete term">
                      <app-icon name="trash" [size]="12"></app-icon>
                      <span>Delete</span>
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>

            <!-- Table Pagination -->
            <app-pagination
              [currentPage]="glossaryPage()"
              [pageSize]="glossaryPageSize"
              [totalItems]="filteredGlossary().length"
              (pageChange)="glossaryPage.set($event)"
            ></app-pagination>
          </div>

          <div class="add-term-panel">
            <span class="panel-heading">Add New Term:</span>
            <div class="add-term-row">
              <input
                type="text"
                class="input-control"
                [(ngModel)]="newTermKey"
                placeholder="Term name (e.g. PM-Kisan)"
              />
              <input
                type="text"
                class="input-control flex-1"
                [(ngModel)]="newTermVal"
                placeholder="Meaning or context (e.g. Direct cash benefit transfer for farmers)"
              />
              <button
                class="btn-primary"
                (click)="addGlossaryTerm()"
                [disabled]="!newTermKey.trim() || !newTermVal.trim()"
              >
                Save Term
              </button>
            </div>
          </div>
        </section>
      </div>

      <!-- Blackout Configuration Modal -->
      <app-dialog
        [isOpen]="isBlackoutModalOpen()"
        title="Configure Election Silent Period"
        (closed)="closeBlackoutModal()"
      >
        <div class="modal-form">
          <div class="legal-notice-box">
            <strong>Statutory Requirement:</strong> No survey results or data may be exported during the 48-hour silent window before polling concludes.
          </div>

          <div class="form-group">
            <label for="bStart">Silent Window Start</label>
            <input
              id="bStart"
              type="datetime-local"
              class="input-control"
              [(ngModel)]="modalBlackoutStart"
            />
          </div>

          <div class="form-group">
            <label for="bEnd">Silent Window End</label>
            <input
              id="bEnd"
              type="datetime-local"
              class="input-control"
              [(ngModel)]="modalBlackoutEnd"
            />
          </div>
        </div>

        <div dialog-actions class="dialog-actions-row">
          <button class="btn-secondary" (click)="closeBlackoutModal()">Cancel</button>
          <button class="btn-warn" (click)="saveBlackoutWindow()" [disabled]="isUpdatingBlackout()">
            <span>{{ isUpdatingBlackout() ? 'Activating...' : 'Activate Silent Window' }}</span>
          </button>
        </div>
      </app-dialog>
    </div>
  `,
  styles: [`
    .gov-page {
      padding: var(--space-6);
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }
    .header-row { margin-bottom: 2px; }
    .page-title { margin: 0; font-size: 22px; font-weight: 800; color: var(--text-primary); }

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

    .gov-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: var(--space-4);
    }
    @media (max-width: 900px) {
      .gov-grid { grid-template-columns: 1fr; }
      .wide-card { grid-column: span 1 !important; }
    }
    .wide-card { grid-column: span 2; }
    .card {
      background: var(--surface-card);
      border: 1px solid var(--surface-border);
      border-radius: var(--radius-card);
      padding: var(--space-4);
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
    }
    .card-title {
      margin: 0;
      font-size: 16px;
      font-weight: 700;
      color: var(--text-primary);
    }
    .status-indicator {
      font-size: 11px;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: var(--radius-full);
      background: var(--surface-subtle);
      color: var(--text-secondary);
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .status-indicator.active {
      background: var(--status-offtopic-bg);
      color: var(--status-offtopic);
    }
    .blackout-details {
      background: var(--surface-subtle);
      padding: 10px 14px;
      border-radius: var(--radius-control);
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 12px;
    }
    .detail-row { display: flex; justify-content: space-between; }
    .detail-label { color: var(--text-muted); }
    .detail-val { font-family: monospace; font-weight: 700; }
    .card-actions { display: flex; gap: 8px; margin-top: auto; }
    .btn-warn {
      background: var(--status-offtopic);
      color: white;
      border: none;
      padding: var(--control-padding);
      border-radius: var(--radius-control);
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }
    .btn-clear {
      background: var(--surface-subtle);
      border: 1px solid var(--surface-border);
      color: var(--text-primary);
      padding: var(--control-padding);
      border-radius: var(--radius-control);
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .version-badge {
      background: var(--surface-subtle);
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 700;
      color: var(--brand-secondary);
    }
    .tag-cloud {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      min-height: 80px;
    }
    .tax-tag {
      background: var(--surface-subtle);
      border: 1px solid var(--surface-border);
      color: var(--brand-secondary);
      padding: 4px 10px;
      border-radius: var(--radius-full);
      font-size: 12px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .btn-remove-tag {
      background: none;
      border: none;
      color: var(--text-muted);
      cursor: pointer;
      font-size: 11px;
      padding: 0;
    }
    .btn-remove-tag:hover { color: var(--status-offtopic); }
    .add-row { display: flex; gap: 8px; }
    .input-control {
      padding: 8px 10px;
      border: 1px solid var(--surface-border);
      border-radius: var(--radius-control);
      background: var(--surface-canvas);
      color: var(--text-primary);
      font-size: 12px;
      outline: none;
    }
    .flex-1 { flex: 1; }
    .btn-primary {
      background: var(--brand-primary);
      color: white;
      border: none;
      padding: var(--control-padding);
      border-radius: var(--radius-control);
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .btn-secondary {
      background: var(--surface-subtle);
      border: 1px solid var(--surface-border);
      color: var(--text-secondary);
      padding: var(--control-padding);
      border-radius: var(--radius-control);
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .glossary-tools { display: flex; gap: 8px; }
    .table-container { overflow-x: auto; max-height: 240px; }
    .glossary-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
    }
    .glossary-table th {
      background: var(--surface-subtle);
      padding: var(--table-cell-padding);
      text-align: left;
      border-bottom: 2px solid var(--surface-border);
      color: var(--text-muted);
      font-weight: 700;
      position: sticky;
      top: 0;
    }
    .glossary-table td {
      padding: var(--table-cell-padding);
      border-bottom: 1px solid var(--surface-border);
    }
    .btn-delete {
      background: none;
      border: none;
      color: var(--status-offtopic);
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .add-term-panel {
      background: var(--surface-subtle);
      border-radius: var(--radius-control);
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .panel-heading { font-size: 11px; font-weight: 700; color: var(--text-muted); }
    .add-term-row { display: flex; gap: 8px; }
    .legal-notice-box {
      background: var(--status-offtopic-bg);
      color: var(--status-offtopic);
      padding: 10px 14px;
      border-radius: var(--radius-control);
      font-size: 12px;
      line-height: 1.4;
    }
    .modal-form { display: flex; flex-direction: column; gap: 14px; }
    .form-group { display: flex; flex-direction: column; gap: 4px; }
    .form-group label { font-size: 11px; font-weight: 700; color: var(--text-secondary); }
    .dialog-actions-row { display: flex; gap: 8px; justify-content: flex-end; }
  `]
})
export class GovernanceComponent implements OnInit {
  private readonly client = inject(ApiClientService);
  private readonly toast = inject(ToastService);

  blackout = signal<BlackoutStatus | null>(null);
  taxonomyVersion = signal('v1.0');
  categories = signal<string[]>(['Roads', 'Water Supply', 'Electricity', 'Sanitation', 'Healthcare', 'Education']);
  glossary = signal<Record<string, string>>({});

  newCategory = '';
  newTermKey = '';
  newTermVal = '';
  glossaryFilter = '';

  isBlackoutModalOpen = signal(false);
  isUpdatingBlackout = signal(false);
  modalBlackoutStart = '';
  modalBlackoutEnd = '';

  glossaryPage = signal(1);
  glossaryPageSize = 10;

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    // 1. Synchronize Blackout Status from Backend
    this.client.getBlackoutStatus('camp-alpha-1').subscribe({
      next: status => this.blackout.set(status),
      error: () => {
        this.blackout.set({
          campaign_id: 'camp-alpha-1',
          is_active: false,
          blackout_start: null,
          blackout_end: null,
          statutory_reference: 'Representation of the People Act 1951, Section 126'
        });
      }
    });

    // 2. Fetch Taxonomy
    this.client.getTaxonomy('camp-alpha-1').subscribe({
      next: res => {
        this.taxonomyVersion.set(res.taxonomy_version || 'v1.0');
        this.categories.set(res.categories || []);
      },
      error: err => this.toast.error('Failed to load taxonomy', err.message)
    });

    // 3. Fetch Glossary
    this.client.getGlossary('camp-alpha-1').subscribe({
      next: res => this.glossary.set(res.glossary || {}),
      error: err => this.toast.error('Failed to load glossary', err.message)
    });
  }

  openBlackoutModal(): void {
    const now = new Date();
    const end = new Date(now.getTime() + 48 * 3600 * 1000);
    this.modalBlackoutStart = now.toISOString().slice(0, 16);
    this.modalBlackoutEnd = end.toISOString().slice(0, 16);
    this.isBlackoutModalOpen.set(true);
  }

  closeBlackoutModal(): void {
    this.isBlackoutModalOpen.set(false);
  }

  saveBlackoutWindow(): void {
    this.isUpdatingBlackout.set(true);
    const startIso = new Date(this.modalBlackoutStart).toISOString();
    const endIso = new Date(this.modalBlackoutEnd).toISOString();

    this.client.setBlackout('camp-alpha-1', startIso, endIso).subscribe({
      next: () => {
        this.isUpdatingBlackout.set(false);
        this.blackout.set({
          campaign_id: 'camp-alpha-1',
          is_active: true,
          blackout_start: startIso,
          blackout_end: endIso,
          statutory_reference: 'Representation of the People Act 1951, Section 126'
        });
        this.closeBlackoutModal();
        this.toast.warning(
          'Silent Period Active',
          'Election silent period is active. External data exports are paused.'
        );
      },
      error: err => {
        this.isUpdatingBlackout.set(false);
        this.toast.error('Failed to set silent window', err.message);
      }
    });
  }

  clearBlackout(): void {
    this.isUpdatingBlackout.set(true);
    this.client.setBlackout('camp-alpha-1', null, null).subscribe({
      next: () => {
        this.isUpdatingBlackout.set(false);
        this.blackout.set({
          campaign_id: 'camp-alpha-1',
          is_active: false,
          blackout_start: null,
          blackout_end: null,
          statutory_reference: 'Representation of the People Act 1951, Section 126'
        });
        this.toast.success('Silent Period Cleared', 'Export capability has been restored.');
      },
      error: err => {
        this.isUpdatingBlackout.set(false);
        this.toast.error('Failed to clear silent window', err.message);
      }
    });
  }

  addCategory(): void {
    const val = this.newCategory.trim();
    if (!val || this.categories().includes(val)) return;

    const updated = [...this.categories(), val];
    const newVer = this.incrementVersion(this.taxonomyVersion());

    this.client.updateTaxonomy('camp-alpha-1', newVer, updated).subscribe({
      next: () => {
        this.categories.set(updated);
        this.taxonomyVersion.set(newVer);
        this.newCategory = '';
        this.toast.success('Categories Updated', `Category '${val}' added successfully.`);
      },
      error: err => this.toast.error('Failed to add category', err.message)
    });
  }

  removeCategory(cat: string): void {
    const updated = this.categories().filter(c => c !== cat);
    const newVer = this.incrementVersion(this.taxonomyVersion());

    this.client.updateTaxonomy('camp-alpha-1', newVer, updated).subscribe({
      next: () => {
        this.categories.set(updated);
        this.taxonomyVersion.set(newVer);
        this.toast.info('Category Removed', `Category '${cat}' removed.`);
      },
      error: err => this.toast.error('Failed to remove category', err.message)
    });
  }

  addGlossaryTerm(): void {
    const key = this.newTermKey.trim();
    const val = this.newTermVal.trim();
    if (!key || !val) return;

    const current = { ...this.glossary(), [key]: val };
    this.client.updateGlossary('camp-alpha-1', current).subscribe({
      next: () => {
        this.glossary.set(current);
        this.newTermKey = '';
        this.newTermVal = '';
        this.toast.success('Term Saved', `'${key}' registered successfully.`);
      },
      error: err => this.toast.error('Failed to save term', err.message)
    });
  }

  deleteGlossaryTerm(key: string): void {
    const current = { ...this.glossary() };
    delete current[key];

    this.client.updateGlossary('camp-alpha-1', current).subscribe({
      next: () => {
        this.glossary.set(current);
        this.toast.info('Term Deleted', `Term '${key}' removed.`);
      },
      error: err => this.toast.error('Failed to delete term', err.message)
    });
  }

  filteredGlossary() {
    const g = this.glossary();
    const entries = Object.entries(g).map(([key, value]) => ({ key, value }));
    if (!this.glossaryFilter.trim()) return entries;
    const filter = this.glossaryFilter.toLowerCase();
    return entries.filter(e => e.key.toLowerCase().includes(filter) || e.value.toLowerCase().includes(filter));
  }

  pagedGlossary(): Array<{key: string; value: string}> {
    const list = this.filteredGlossary();
    const start = (this.glossaryPage() - 1) * this.glossaryPageSize;
    return list.slice(start, start + this.glossaryPageSize);
  }

  exportGlossaryJson(): void {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(this.glossary(), null, 2));
    const a = document.createElement('a');
    a.href = dataStr;
    a.download = `vernacular_glossary_camp_alpha_1.json`;
    a.click();
    this.toast.success('Glossary Exported', 'Downloaded terms in structured JSON format.');
  }

  private incrementVersion(ver: string): string {
    const num = parseFloat(ver.replace('v', '')) || 1.0;
    return `v${(num + 0.1).toFixed(1)}`;
  }
}
