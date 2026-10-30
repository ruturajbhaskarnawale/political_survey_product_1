# ADR-006: Test Tooling and Unit/Component Test Runner

**Status**: Accepted  
**Date**: 2026-10-29  
**Deciders**: Senior Angular Architect, QA Lead  

---

## Context
The existing setup uses Karma and Jasmine via `@angular-devkit/build-angular:karma`.
The current test execution has two major liabilities:
1. **Broken Test**: `app.component.spec.ts` fails TS compilation with `TS2339: Property 'title' does not exist on type 'AppComponent'`.
2. **Karma Deprecation**: The Angular team officially deprecated Karma in Angular 16 and recommends transitioning to modern, faster test runners that do not require full browser instantiation for simple unit tests.

## Options Considered
1. **Maintain Karma + Jasmine**: Legacy runner, slow startup, requires Chrome launcher binaries on host, deprecated by Angular team.
2. **Vitest / Jest via Experimental Builder or Native ESM**: Ultra-fast (sub-second execution), native TypeScript support, compatible with Jasmine/Jest syntax (`describe`, `it`, `expect`).
3. **Web Test Runner (`@web/test-runner`)**: Official Angular CLI experimental test runner for browser-native ESM testing.

## Decision
1. **Immediate Baseline (Gate 0 & Gate 1)**: Fix the existing Jasmine spec in `app.component.spec.ts` so Karma builds and executes cleanly with headless Chrome on Windows.
2. **Phase 1 Runner Migration**: Migrate the project from Karma to **Vitest** (or Angular's modern test runner builder).
3. **Test Scope Standards**:
   - Every service must have 100% unit test coverage for error mapping, auth interceptors, and retry policies.
   - Every component must have component harness tests verifying DOM rendering, keyboard navigation, and signal reactions.

## Consequences
- **Positive**: 10x faster test runs; eliminates Karma deprecation warnings; seamless CI integration without browser binary dependencies.
- **Negative**: Requires updating test scripts and tsconfig configurations during Phase 1.

