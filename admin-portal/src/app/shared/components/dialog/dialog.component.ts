import { Component, Input, Output, EventEmitter, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-dialog',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <div
      *ngIf="isOpen"
      class="dialog-overlay"
      (click)="onBackdropClick($event)"
      role="presentation"
    >
      <div
        class="dialog-card"
        role="dialog"
        aria-modal="true"
        [attr.aria-labelledby]="titleId"
      >
        <div class="dialog-header">
          <div>
            <h3 [id]="titleId" class="dialog-title">{{ title }}</h3>
            <p *ngIf="subtitle" class="dialog-subtitle">{{ subtitle }}</p>
          </div>
          <button
            class="btn-close"
            (click)="close()"
            aria-label="Close dialog"
          >
            <app-icon name="close" [size]="14"></app-icon>
          </button>
        </div>

        <div class="dialog-body">
          <ng-content></ng-content>
        </div>

        <div *ngIf="showFooter" class="dialog-footer">
          <ng-content select="[dialog-actions]"></ng-content>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .dialog-overlay {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.6);
      backdrop-filter: blur(2px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      padding: 16px;
      animation: fadeIn 0.15s ease-out;
    }
    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    .dialog-card {
      background: var(--surface-card);
      border: 1px solid var(--surface-border);
      border-radius: var(--radius-card);
      width: 100%;
      max-width: 540px;
      max-height: 90vh;
      display: flex;
      flex-direction: column;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
      animation: scaleIn 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      overflow: hidden;
    }
    @keyframes scaleIn {
      from { transform: scale(0.95); opacity: 0; }
      to { transform: scale(1); opacity: 1; }
    }
    .dialog-header {
      padding: 20px 24px;
      border-bottom: 1px solid var(--surface-border);
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 16px;
    }
    .dialog-title {
      margin: 0;
      font-size: 17px;
      font-weight: 700;
      color: var(--text-primary);
    }
    .dialog-subtitle {
      margin: 4px 0 0 0;
      font-size: 12px;
      color: var(--text-secondary);
      line-height: 1.4;
    }
    .btn-close {
      background: none;
      border: none;
      font-size: 16px;
      color: var(--text-muted);
      cursor: pointer;
      padding: 4px;
      border-radius: 4px;
    }
    .btn-close:hover { color: var(--text-primary); }
    .dialog-body {
      padding: 20px 24px;
      overflow-y: auto;
      flex: 1;
      font-size: 13px;
    }
    .dialog-footer {
      padding: 16px 24px;
      border-top: 1px solid var(--surface-border);
      background: var(--surface-canvas);
      display: flex;
      justify-content: flex-end;
      gap: 8px;
    }
  `]
})
export class DialogComponent {
  @Input() isOpen = false;
  @Input() title = '';
  @Input() subtitle = '';
  @Input() showFooter = true;
  @Input() titleId = 'dialog-title-' + Math.random().toString(36).substring(2, 7);

  @Output() closed = new EventEmitter<void>();

  @HostListener('document:keydown.escape')
  handleEscape(): void {
    if (this.isOpen) {
      this.close();
    }
  }

  close(): void {
    this.closed.emit();
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.close();
    }
  }
}

