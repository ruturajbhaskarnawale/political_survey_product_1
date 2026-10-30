# ADR-002: UI Foundation — Angular CDK with Custom Tokens vs. Angular Material

**Status**: Accepted  
**Date**: 2026-10-29  
**Deciders**: Senior Angular Architect, Product Designer  

---

## Context
The supervisor console requires a data-dense, highly customized interface with:
- Bespoke design tokens shared with the mobile application (brand teal `#0F766E`, indigo `#4338CA`, dark mode equivalents).
- Dual density toggles (Comfortable vs. Compact).
- Accessible primitive behaviors: focus trapping in modals, keyboard navigation, accessible drawers, overlays, and virtual scrolling.

Two potential UI foundations were considered:
1. **Angular Material (`@angular/material`)**: Complete UI component library adhering to Google Material 3 guidelines.
2. **Angular CDK (`@angular/cdk`) + Custom CSS Design Tokens**: Headless behavioral primitives combined with semantic CSS custom properties.

## Decision
Adopt **Angular CDK (`@angular/cdk@18/19`) with custom CSS custom properties (Design Tokens)**. Do not adopt `@angular/material`.

### Rationale
1. **Design System Fidelity**: The product specification mandates custom color tokens (teal `#0F766E`, indigo `#4338CA`), specific corner radii (8px controls, 16px cards), and compact tabular density. Overriding Material 3's deep CSS variables to meet these exact tokens creates brittle, high-maintenance stylesheets.
2. **Bundle Size**: Angular Material components add ~150-250 kB to the initial bundle. CDK provides only the required behavioral primitives (`a11y`, `dialog`, `overlay`, `scrolling`, `portal`) with zero aesthetic baggage (~30 kB).
3. **Multi-Platform Consistency**: Custom CSS variables match 1:1 with Flutter's theme tokens defined in `mobile/lib/core/design/theme_tokens.dart`.
4. **Accessibility Built-In**: CDK provides battle-tested accessibility utilities (`FocusTrap`, `LiveAnnouncer`, `ListKeyManager`, `AriaDescriber`) without imposing opinionated DOM structures.

## Consequences
- **Positive**: Complete control over styling; exact alignment with Section 8 Design Language; small bundle size; perfect dark mode and density switching.
- **Negative**: Requires writing clean, accessible styling for base controls (buttons, inputs, chips) in the shared component catalog.

