import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FraudLevel } from '../../../core/api/api.models';
import { IconComponent, IconName } from '../icon/icon.component';

@Component({
  selector: 'app-risk-chip',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <span class="risk-chip" [ngClass]="'risk-' + levelClass">
      <app-icon [name]="iconName" [size]="12" class="risk-icon"></app-icon>
      <span class="risk-text">{{ text }}</span>
    </span>
  `,
  styles: [`
    .risk-chip {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 3px 8px;
      border-radius: var(--radius-full);
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.3px;
      white-space: nowrap;
    }
    .risk-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .risk-low { background: var(--risk-low-bg); color: var(--risk-low); }
    .risk-medium { background: var(--risk-medium-bg); color: var(--risk-medium); }
    .risk-high { background: var(--risk-high-bg); color: var(--risk-high); }
  `]
})
export class RiskChipComponent {
  @Input() set risk(val: FraudLevel | string | undefined) {
    this.level = val;
  }

  @Input() set level(val: FraudLevel | string | undefined) {
    const l = (val || 'low').toLowerCase();
    this.levelClass = l;

    if (l === 'high') {
      this.iconName = 'alert-triangle';
      this.text = 'HIGH RISK';
    } else if (l === 'medium') {
      this.iconName = 'alert-circle';
      this.text = 'MED RISK';
    } else {
      this.iconName = 'check';
      this.text = 'LOW RISK';
    }
  }

  levelClass = 'low';
  iconName: IconName = 'check';
  text = 'LOW RISK';
}
