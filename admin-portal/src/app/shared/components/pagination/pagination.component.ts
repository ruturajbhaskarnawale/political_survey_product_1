import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <div class="pagination-bar" role="navigation" aria-label="Pagination Navigation">
      <div class="pagination-info">
        <span *ngIf="totalItems > 0">
          Showing <strong>{{ fromItem }}</strong>–<strong>{{ toItem }}</strong> of <strong>{{ totalItems }}</strong> entries
        </span>
        <span *ngIf="totalItems === 0" class="muted">
          No entries
        </span>
      </div>

      <div class="pagination-actions" *ngIf="totalPages > 1 || showAlways">
        <button
          type="button"
          class="btn-page"
          [disabled]="currentPage <= 1"
          (click)="changePage(currentPage - 1)"
          aria-label="Previous Page"
        >
          <app-icon name="chevron-left" [size]="14"></app-icon>
          <span>Prev</span>
        </button>

        <span class="page-indicator">
          Page <strong>{{ currentPage }}</strong> of <strong>{{ totalPages }}</strong>
        </span>

        <button
          type="button"
          class="btn-page"
          [disabled]="currentPage >= totalPages"
          (click)="changePage(currentPage + 1)"
          aria-label="Next Page"
        >
          <span>Next</span>
          <app-icon name="chevron-right" [size]="14"></app-icon>
        </button>
      </div>
    </div>
  `,
  styles: [`
    .pagination-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-4, 16px);
      padding: var(--space-3, 12px) var(--space-4, 16px);
      background: var(--surface-raised, #ffffff);
      border-top: 1px solid var(--border, #e2e8f0);
      font-size: var(--font-xs, 12px);
      color: var(--text-secondary, #64748b);
      flex-wrap: wrap;
    }

    .pagination-info strong {
      color: var(--text-primary, #0f172a);
      font-weight: 600;
    }

    .muted {
      color: var(--text-muted, #94a3b8);
    }

    .pagination-actions {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2, 8px);
    }

    .page-indicator {
      padding: 0 var(--space-2, 8px);
      color: var(--text-secondary, #475569);
    }

    .page-indicator strong {
      color: var(--text-primary, #0f172a);
    }

    .btn-page {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 14px;
      border: 1px solid var(--surface-border, #cbd5e1);
      border-radius: var(--radius-control, 8px);
      background: var(--surface-subtle, #ffffff);
      color: var(--text-primary, #334155);
      font-size: var(--font-xs, 12px);
      font-weight: 600;
      cursor: pointer;
      transition: all var(--motion-fast, 120ms);
      line-height: 1;
    }

    .btn-page:hover:not(:disabled) {
      background: var(--brand-primary, #0F766E);
      border-color: var(--brand-primary, #0F766E);
      color: var(--text-inverse, #ffffff);
      transform: translateY(-1px);
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.2);
    }

    .btn-page:active:not(:disabled) {
      transform: translateY(1px) scale(0.97);
    }

    .btn-page:disabled {
      opacity: 0.45;
      cursor: not-allowed;
      border-color: var(--surface-border, #e2e8f0);
    }

    :host-context([data-theme="dark"]) .pagination-bar {
      background: var(--surface-card, #14211E);
      border-top-color: var(--surface-border, #233b36);
      color: var(--text-secondary, #94a3b8);
    }

    :host-context([data-theme="dark"]) .pagination-info strong,
    :host-context([data-theme="dark"]) .page-indicator strong {
      color: var(--text-primary, #f1f5f9);
    }

    :host-context([data-theme="dark"]) .btn-page {
      background: var(--surface-subtle, #192724);
      border-color: var(--surface-border, #233b36);
      color: var(--text-primary, #e2e8f0);
    }

    :host-context([data-theme="dark"]) .btn-page:hover:not(:disabled) {
      background: var(--brand-primary, #5EEAD4);
      border-color: var(--brand-primary, #5EEAD4);
      color: var(--text-inverse, #0B1412);
    }
  `]
})
export class PaginationComponent {
  @Input() currentPage: number = 1;
  @Input() pageSize: number = 10;
  @Input() totalItems: number = 0;
  @Input() showAlways: boolean = false;

  @Output() pageChange = new EventEmitter<number>();

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.totalItems / this.pageSize));
  }

  get fromItem(): number {
    if (this.totalItems === 0) return 0;
    return (this.currentPage - 1) * this.pageSize + 1;
  }

  get toItem(): number {
    return Math.min(this.totalItems, this.currentPage * this.pageSize);
  }

  changePage(newPage: number): void {
    if (newPage >= 1 && newPage <= this.totalPages && newPage !== this.currentPage) {
      this.pageChange.emit(newPage);
    }
  }
}

