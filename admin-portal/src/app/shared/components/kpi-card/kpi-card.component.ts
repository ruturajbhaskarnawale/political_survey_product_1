import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-kpi-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="kpi-card" [ngClass]="'variant-' + variant">
      <div class="kpi-header">
        <span class="kpi-label">{{ label }}</span>
        <span *ngIf="badge" class="kpi-badge">{{ badge }}</span>
      </div>

      <div class="kpi-value-row">
        <span class="kpi-value">{{ value }}</span>
        <span *ngIf="unit && value !== 'NA' && value !== 'N/A'" class="kpi-unit">{{ unit }}</span>
      </div>

      <div *ngIf="subtext || attribution" class="kpi-footer">
        <span *ngIf="subtext" class="kpi-subtext">{{ subtext }}</span>
        <span *ngIf="attribution" class="kpi-attribution">{{ attribution }}</span>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
    }
    .kpi-card {
      background: var(--surface-card, #ffffff);
      border: 1px solid var(--surface-border, #e2e8f0);
      border-radius: var(--radius-card, 14px);
      padding: 18px 20px;
      min-height: 84px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 4px;
      box-sizing: border-box;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
      transition: transform 200ms ease, box-shadow 200ms ease, border-color 200ms ease;
    }
    .kpi-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 16px -2px rgba(0, 0, 0, 0.08);
      border-color: var(--brand-primary, #0f766e);
    }
    .kpi-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .kpi-label {
      font-size: 11.5px;
      font-weight: 700;
      color: var(--text-secondary, #475569);
      letter-spacing: 0.4px;
      text-transform: uppercase;
    }
    .kpi-badge {
      font-size: 10px;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 9999px;
      background: var(--surface-subtle, #f1f5f9);
      color: var(--brand-primary, #0f766e);
      border: 1px solid rgba(15, 118, 110, 0.15);
      white-space: nowrap;
    }
    .kpi-value-row {
      display: flex;
      align-items: baseline;
      gap: 4px;
      margin: 4px 0 0 0;
    }
    .kpi-value {
      font-size: 26px;
      font-weight: 800;
      color: var(--text-primary, #0f172a);
      letter-spacing: -0.5px;
      line-height: 1.1;
    }
    .kpi-unit {
      font-size: 13px;
      font-weight: 700;
      color: var(--text-muted, #64748b);
    }
    .kpi-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 11px;
      color: var(--text-muted, #64748b);
      margin-top: 4px;
    }
    .kpi-subtext {
      flex: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .kpi-attribution {
      font-size: 10px;
      color: var(--text-muted, #64748b);
      opacity: 0.85;
      white-space: nowrap;
    }
    .variant-highlight .kpi-value {
      color: var(--brand-primary, #0f766e);
    }
    .variant-warn .kpi-value {
      color: var(--status-uncertain, #b45309);
    }
    .variant-error .kpi-value {
      color: var(--status-offtopic, #b91c1c);
    }
  `]
})
export class KpiCardComponent {
  @Input() label: string = '';
  @Input() value: string | number = 'NA';
  @Input() unit?: string;
  @Input() subtext?: string;
  @Input() attribution?: string;
  @Input() badge?: string;
  @Input() variant: 'default' | 'highlight' | 'warn' | 'error' = 'default';
}
