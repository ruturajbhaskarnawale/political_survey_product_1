import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IconComponent, IconName } from '../icon/icon.component';

@Component({
  selector: 'app-status-chip',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <span class="status-chip" [ngClass]="'chip-' + statusClass">
      <app-icon [name]="iconName" [size]="12" class="chip-icon"></app-icon>
      <span class="chip-label">{{ label }}</span>
    </span>
  `,
  styles: [`
    .status-chip {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 3px 8px;
      border-radius: var(--radius-full);
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.3px;
      text-transform: uppercase;
      white-space: nowrap;
    }
    .chip-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .chip-relevant, .chip-verified, .chip-confirmed {
      background: var(--status-relevant-bg);
      color: var(--status-relevant);
    }
    .chip-offtopic, .chip-disputed, .chip-disputed_ghost {
      background: var(--status-offtopic-bg);
      color: var(--status-offtopic);
    }
    .chip-uncertain, .chip-needs_review, .chip-pending {
      background: var(--status-uncertain-bg);
      color: var(--status-uncertain);
    }
    .chip-neutral {
      background: var(--surface-subtle);
      color: var(--text-secondary);
    }
  `]
})
export class StatusChipComponent {
  @Input() set status(val: string) {
    const s = (val || '').toLowerCase();
    this.statusClass = s;
    this.label = val || 'Unknown';

    if (s.includes('relevant') || s.includes('verified') || s.includes('confirmed')) {
      this.iconName = 'check';
    } else if (s.includes('offtopic') || s.includes('disputed') || s.includes('ghost')) {
      this.iconName = 'x';
    } else if (s.includes('review') || s.includes('pending') || s.includes('uncertain')) {
      this.iconName = 'clock';
    } else {
      this.iconName = 'alert-circle';
    }
  }

  statusClass = 'neutral';
  label = '';
  iconName: IconName = 'alert-circle';
}
