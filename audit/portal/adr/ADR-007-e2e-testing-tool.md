# ADR-007: End-to-End (E2E) Testing Framework Selection

**Status**: Accepted  
**Date**: 2026-10-29  
**Deciders**: Senior Angular Architect, Security Reviewer, QA Lead  

---

## Context
The supervisor console requires rigorous end-to-end verification of critical user journeys:
1. Multi-role authentication & RBAC boundary testing (Analyst vs. Supervisor vs. Admin).
2. Supervisor Review flow: opening review drawer, waveform scrubbing, correcting topic/sentiment with mandatory justification, undo window.
3. Verification Callbacks: sample generation, outcome recording, masked phone numbers.
4. Election Silent Period Blackout: verifying export downloads fail closed with statutory HTTP 403 messaging.
5. Automated WCAG 2.2 AA accessibility scans and hostile-string XSS injection testing.

## Options Considered
1. **Cypress**: Popular developer-friendly runner, but runs inside browser iframe, has historical issues with multiple tabs/storage states, and slower parallel runs.
2. **Playwright (`@playwright/test`)**: Modern multi-browser automation framework created by Microsoft. Native multi-context support, fast headless execution, robust network mocking, clipboard access, and direct integration with `@axe-core/playwright`.

## Decision
Adopt **Playwright (`@playwright/test`)** as the standard E2E testing framework:
1. **Multi-Role Contexts**: Playwright easily persists authenticated storage state (`analyst.json`, `supervisor.json`, `admin.json`), allowing instant role-switch testing without repeating login workflows.
2. **Automated Accessibility Testing**: Integrate `@axe-core/playwright` to run automated WCAG 2.2 AA accessibility audits on every screen during CI runs.
3. **Network Interception & Mocking**: Enables testing the frontend against the dev mock API and simulating network failures, 401 token expiration, and 403 election blackout states.
4. **Cross-Platform**: Operates reliably in headless mode on both Windows developers machines and Linux CI runners.

## Consequences
- **Positive**: Exceptional speed, reliable test isolation, native role switching, integrated accessibility scanning.
- **Negative**: Adds Playwright devDependencies and browser binaries (~150 MB in CI cache).

