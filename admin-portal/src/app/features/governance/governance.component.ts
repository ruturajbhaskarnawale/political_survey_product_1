import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SurveyAdminService } from '../../core/services/survey-admin.service';

@Component({
  selector: 'app-governance',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="gov-container">
      <div class="header-row">
        <div>
          <h2>Campaign Governance, Taxonomies & Guardrails</h2>
          <p class="subtitle">Issue taxonomy versioning, vernacular jargon dictionaries, and election blackout guardrails</p>
        </div>
      </div>

      <div class="gov-grid">
        <!-- Election Silent Period Guardrail -->
        <div class="card blackout-card">
          <div class="card-header">
            <h3>Election Silent Period Guardrail (F17)</h3>
            <span class="law-badge">RPA 1951 § 126</span>
          </div>
          <p class="card-desc">
            Statutory 48-hour silent period before close of polling. When active, all external survey exports fail closed with HTTP 403.
          </p>
          <div class="blackout-status" [class.active]="isBlackoutActive">
            STATUS: <strong>{{ isBlackoutActive ? 'ACTIVE (EXPORTS BLOCKED)' : 'INACTIVE (EXPORTS PERMITTED)' }}</strong>
          </div>
          <div class="button-row">
            <button class="btn-warn" (click)="toggleBlackout(true)">Activate 48h Election Blackout</button>
            <button class="btn-clear" (click)="toggleBlackout(false)">Clear Blackout Window</button>
          </div>
        </div>

        <!-- Issue Taxonomy Editor -->
        <div class="card">
          <div class="card-header">
            <h3>Civic Issue Taxonomy (F15)</h3>
            <span class="ver-badge">{{ taxonomyVersion() }}</span>
          </div>
          <p class="card-desc">Versioned categories extracted by the non-partisan AI classification pipeline.</p>
          
          <div class="tag-cloud">
            <span class="tax-tag" *ngFor="let cat of categories()">
              {{ cat }}
            </span>
          </div>

          <div class="add-row">
            <input type="text" [(ngModel)]="newCategory" placeholder="Add civic issue (e.g. Healthcare Clinics)..." class="input-text" />
            <button class="btn-add" (click)="addCategory()">Add Category</button>
          </div>
        </div>

        <!-- Vernacular Glossary -->
        <div class="card wide-card">
          <div class="card-header">
            <h3>Campaign Vernacular Glossary & Code-Switching (F14)</h3>
          </div>
          <p class="card-desc">Domain terms and welfare scheme jargon injected into speech recognition prompts.</p>
          
          <table class="glossary-table">
            <thead>
              <tr>
                <th>Vernacular Scheme / Term</th>
                <th>Context / Definition</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let term of glossaryEntries()">
                <td><strong>{{ term.key }}</strong></td>
                <td>{{ term.value }}</td>
              </tr>
            </tbody>
          </table>

          <div class="add-term-row">
            <input type="text" [(ngModel)]="newTermKey" placeholder="Scheme name (e.g. PM-Kisan)" class="input-text" />
            <input type="text" [(ngModel)]="newTermVal" placeholder="Definition (Direct income support for farmers)" class="input-text flex-1" />
            <button class="btn-add" (click)="addGlossaryTerm()">Save Term</button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .gov-container { padding: 24px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    .header-row { margin-bottom: 24px; }
    h2 { margin: 0; color: #1e293b; font-size: 24px; }
    .subtitle { margin: 4px 0 0; color: #64748b; font-size: 14px; }
    .gov-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    .card { background: white; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; }
    .wide-card { grid-column: span 2; }
    .card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
    .card-header h3 { margin: 0; font-size: 16px; color: #0f172a; }
    .card-desc { margin: 0 0 16px; font-size: 12px; color: #64748b; }
    .law-badge { background: #fee2e2; color: #991b1b; padding: 2px 8px; border-radius: 4px; font-weight: 700; font-size: 11px; }
    .ver-badge { background: #f1f5f9; padding: 2px 8px; border-radius: 4px; font-weight: 700; font-size: 11px; }
    .blackout-status { padding: 10px; border-radius: 4px; font-size: 12px; background: #f1f5f9; color: #475569; margin-bottom: 16px; }
    .blackout-status.active { background: #fee2e2; color: #991b1b; border: 1px solid #fca5a5; }
    .button-row { display: flex; gap: 8px; }
    .btn-warn { background: #ef4444; color: white; border: none; padding: 8px 12px; border-radius: 4px; font-weight: 600; font-size: 12px; cursor: pointer; }
    .btn-clear { background: #f1f5f9; border: 1px solid #cbd5e1; padding: 8px 12px; border-radius: 4px; font-weight: 600; font-size: 12px; cursor: pointer; }
    .tag-cloud { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 16px; }
    .tax-tag { background: #e0e7ff; color: #3730a3; padding: 4px 10px; border-radius: 12px; font-size: 12px; font-weight: 600; }
    .input-text { padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 4px; font-size: 13px; }
    .flex-1 { flex: 1; }
    .btn-add { background: #3b82f6; color: white; border: none; padding: 8px 14px; border-radius: 4px; font-weight: 600; font-size: 12px; cursor: pointer; }
    .add-row { display: flex; gap: 8px; }
    .add-term-row { display: flex; gap: 8px; margin-top: 16px; }
    .glossary-table { width: 100%; border-collapse: collapse; font-size: 13px; }
    .glossary-table th { background: #f8fafc; padding: 10px; text-align: left; border-bottom: 2px solid #e2e8f0; color: #475569; }
    .glossary-table td { padding: 10px; border-bottom: 1px solid #f1f5f9; }
  `]
})
export class GovernanceComponent implements OnInit {
  isBlackoutActive = false;
  taxonomyVersion = signal('v1.0');
  categories = signal<string[]>(['Roads', 'Water Supply', 'Electricity', 'Sanitation', 'Healthcare', 'Education']);
  glossary = signal<Record<string, string>>({});
  newCategory = '';
  newTermKey = '';
  newTermVal = '';

  constructor(private adminService: SurveyAdminService) {}

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.adminService.getTaxonomy().subscribe(res => {
      this.taxonomyVersion.set(res.taxonomy_version || 'v1.0');
      this.categories.set(res.categories || []);
    });
    this.adminService.getGlossary().subscribe(res => {
      this.glossary.set(res.glossary || {});
    });
  }

  toggleBlackout(activate: boolean): void {
    if (activate) {
      const now = new Date();
      const end = new Date(now.getTime() + 48 * 3600 * 1000);
      this.adminService.setBlackout('camp-alpha-1', now.toISOString(), end.toISOString()).subscribe(() => {
        this.isBlackoutActive = true;
        alert('Election silent period blackout activated! All exports are locked.');
      });
    } else {
      this.adminService.setBlackout('camp-alpha-1', null, null).subscribe(() => {
        this.isBlackoutActive = false;
        alert('Election silent period blackout cleared.');
      });
    }
  }

  addCategory(): void {
    if (!this.newCategory.trim()) return;
    const updated = [...this.categories(), this.newCategory.trim()];
    this.adminService.updateTaxonomy('camp-alpha-1', 'v2.0', updated).subscribe(() => {
      this.categories.set(updated);
      this.taxonomyVersion.set('v2.0');
      this.newCategory = '';
      alert('Issue category added and taxonomy updated to v2.0.');
    });
  }

  addGlossaryTerm(): void {
    if (!this.newTermKey.trim() || !this.newTermVal.trim()) return;
    const current = { ...this.glossary(), [this.newTermKey.trim()]: this.newTermVal.trim() };
    this.adminService.updateGlossary('camp-alpha-1', current).subscribe(() => {
      this.glossary.set(current);
      this.newTermKey = '';
      this.newTermVal = '';
      alert('Vernacular term saved.');
    });
  }

  glossaryEntries() {
    return Object.entries(this.glossary()).map(([key, value]) => ({ key, value }));
  }
}

