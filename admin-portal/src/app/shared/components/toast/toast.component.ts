import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastService, ToastMessage } from '../../../core/services/toast.service';
import { IconComponent, IconName } from '../icon/icon.component';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <div class="toast-viewport" role="region" aria-live="polite" aria-label="Notifications">
      <div
        *ngFor="let toast of toastService.toasts()"
        class="toast-card"
        [ngClass]="'toast-' + toast.type"
        role="alert"
      >
        <span class="toast-icon" aria-hidden="true">
          <app-icon [name]="getIconName(toast.type)" [size]="16"></app-icon>
        </span>
        <div class="toast-content">
          <strong class="toast-title">{{ toast.title }}</strong>
          <span *ngIf="toast.message" class="toast-desc">{{ toast.message }}</span>
        </div>
        <button
          class="btn-dismiss"
          (click)="toastService.dismiss(toast.id)"
          aria-label="Dismiss notification"
        >
          <app-icon name="close" [size]="12"></app-icon>
        </button>
      </div>
    </div>
  `,
  styles: [`
    .toast-viewport {
      position: fixed;
      bottom: 24px;
      right: 24px;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      gap: 10px;
      max-width: 420px;
      width: calc(100vw - 48px);
      pointer-events: none;
    }
    .toast-card {
      pointer-events: auto;
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: 14px 16px;
      border-radius: var(--radius-control);
      background: var(--surface-card);
      border: 1px solid var(--surface-border);
      box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.15), 0 4px 6px -4px rgba(0, 0, 0, 0.1);
      color: var(--text-primary);
      animation: slideIn 0.25s cubic-bezier(0.16, 1, 0.3, 1);
    }
    @keyframes slideIn {
      from { transform: translateX(100%); opacity: 0; }
      to { transform: translateX(0); opacity: 1; }
    }
    .toast-icon { display: flex; align-items: center; justify-content: center; margin-top: 2px; }
    .toast-success { border-left: 4px solid var(--status-relevant); }
    .toast-success .toast-icon { color: var(--status-relevant); }
    .toast-error { border-left: 4px solid var(--status-offtopic); }
    .toast-error .toast-icon { color: var(--status-offtopic); }
    .toast-warning { border-left: 4px solid var(--status-uncertain); }
    .toast-warning .toast-icon { color: var(--status-uncertain); }
    .toast-info { border-left: 4px solid var(--brand-secondary); }
    .toast-info .toast-icon { color: var(--brand-secondary); }
    .toast-content { flex: 1; display: flex; flex-direction: column; gap: 2px; }
    .toast-title { font-size: 13px; font-weight: 700; }
    .toast-desc { font-size: 12px; color: var(--text-secondary); line-height: 1.4; }
    .btn-dismiss {
      background: none;
      border: none;
      color: var(--text-muted);
      cursor: pointer;
      padding: 2px 4px;
      border-radius: 4px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .btn-dismiss:hover { color: var(--text-primary); }
  `]
})
export class ToastComponent {
  readonly toastService = inject(ToastService);

  getIconName(type: string): IconName {
    switch (type) {
      case 'success': return 'check';
      case 'error': return 'alert-triangle';
      case 'warning': return 'alert-circle';
      default: return 'alert-circle';
    }
  }
}

