# ADR-005: High-Density Table Architecture and Virtual Scrolling

**Status**: Accepted  
**Date**: 2026-10-29  
**Deciders**: Senior Angular Architect, Performance Engineer  

---

## Context
The supervisor console must handle high-volume datasets:
- Polling booth quota tracking across 200–500 booths per constituency.
- Review queue and survey explorer querying up to 50,000 survey records.
- Requirements include: sort, filter, server-side pagination, column chooser, saved views, and high-performance scrolling.

## Options Considered
1. **Commercial Data Grids (AG-Grid, Kendo UI)**: Heavyweight (300+ kB), proprietary licensing, complex customization.
2. **Angular CDK Scrolling (`@angular/cdk/scrolling`) + Custom Accessible DataTable Component**: Native Angular virtual viewport, headless, zero license fees, full control over keyboard navigation and accessibility.
3. **Pure DOM Pagination (No Virtual Scroll)**: Traditional paginated tables without virtual DOM recycling.

## Decision
Adopt **Angular CDK Virtual Scroll (`cdk-virtual-scroll-viewport`) wrapped in a Custom Accessible DataTable Component**:
1. **Server-Side Pagination & Cursor Navigation**: For large survey queries (>1000 items), enforce server-side pagination with page sizes of 25, 50, or 100 items.
2. **Virtual Scrolling for Dense Views**: Use `cdk-virtual-scroll-viewport` with fixed item sizes (e.g. 48px row height) for long in-memory lists (such as the 200+ Polling Booth table and Audit Log viewer).
3. **Accessibility Standards**: Enforce ARIA table roles (`role="table"`, `role="rowheader"`, `aria-sort`), visible column headers during scroll, and roving tabindex keyboard navigation.
4. **Column Chooser**: Store column visibility preferences in `localStorage` keyed by user and tenant.

## Consequences
- **Positive**: Blazing fast rendering (60 FPS scrolling with 10,000 items in DOM memory); adheres to bundle budgets; full accessibility compliance.
- **Negative**: Virtual scrolling requires fixed or predictable row heights to calculate scroll offsets accurately.

