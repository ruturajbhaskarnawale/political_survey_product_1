# ADR-001: Angular Target Version and Upgrade Path

**Status**: Accepted  
**Date**: 2026-10-29  
**Deciders**: Senior Angular Architect, Security Reviewer  

---

## Context
The existing `admin-portal` is scaffolded on **Angular 18.2.0** with `@angular/cli@18.2.21`, running on Node `v22.14.0` (Node 22 LTS). Angular 18 is currently supported with long-term support (LTS). Angular 19 is released and offers stable `linkedSignal()`, `resource()`, and refined standalone APIs.

Per Ground Rule 10: *"Verify versions of Angular, Node and every library before pinning. Use a currently supported Angular major and a supported Node LTS."*  
Per Phase 1 Rule: *"Upgrade Angular one major version at a time with ng update, building and testing after each step. Pin Node. Strict TypeScript, lint rules, bundle budgets."*

## Decision
1. **Pin Node.js Runtime**: Enforce Node `22.x` (LTS "Jod") via `.nvmrc` and `engines` field in `package.json`.
2. **Phase 1 Upgrade Sequence**:
   - **Step 1**: Baseline stabilization on current **Angular 18.2.x** (fix broken spec, remove hardcoded credentials, add ESLint).
   - **Step 2**: Execute `ng update @angular/core@19 @angular/cli@19` one major version at a time per guideline.
   - **Step 3**: Verify build, type-checking, and test suite after each step.
3. **TypeScript & Strictness**: Enable `"strict": true`, `"noImplicitAny": true`, `"strictNullChecks": true` in `tsconfig.json`.

## Consequences
- **Positive**: Clean upgrade path aligned with official Angular tooling; eliminates deprecated compiler APIs; guarantees compatibility with Node 22 LTS.
- **Negative**: Requires careful testing of test runner configurations during the Angular 18 -> 19 transition.

