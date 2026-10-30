# Admin Portal Modernization & Refactoring Plan

**Target Application**: `admin-portal/`  
**Standard**: Evidence-Based Engineering, Zero Data Fabrication, Strict Gate Control  
**Document Version**: 1.0.0 (Phase 0 Planning Baseline)  
**Date**: October 29, 2026  

---

## 1. Master Phase & Gate Structure

```mermaid
flowchart TD
    G0["Gate 0: Phase 0 Verification & ADRs Approved"] --> P1["Phase 1: Foundation, Security & Quality Base"]
    P1 --> G1["Gate 1: Angular/Node Pinned, Guards Tested, CI Green"]
    G1 --> P2["Phase 2: Design System & Core 5 Tabs Redesign"]
    P2 --> G2["Gate 2: Screenshots, Dark/Light, EN/MR, Keyboard Audit"]
    G2 --> P3["Phase 3: New Oversight Modules & Dev Mock"]
    P3 --> G3["Gate 3: All Coverage Matrix Rows Complete or Mocked"]
    G3 --> P4["Phase 4: Hardening, WCAG 2.2 AA & Release"]
    P4 --> G4["Gate 4: Final Acceptance & Release Sign-Off"]
```

| Phase | Core Objective | Key Deliverables | Gate Exit Criteria |
|:---|:---|:---|:---|
| **Phase 0** | Baseline Verification & Planning | Verification report, Coverage matrix, Backend gaps, ADRs 001–007 | **Gate 0**: Verification and ADRs reviewed & approved. |
| **Phase 1** | Foundation, Security & Quality Base | Pinned Node/Angular, strict TS, ESLint, remove auto-login, `/login` screen, `authGuard`, `roleGuard`, typed API client, dev mock mode, fixed test runner. | **Gate 1**: Builds on supported Node/Angular, guards proven by tests, zero credentials in source, CI green. |
| **Phase 2** | Design System & Core 5 Tabs Redesign | Teal/indigo design tokens, atomic components (Shell, TopBar, DataTable, AudioPlayer, Modal), rebuilt Dashboard, Review Queue (real audio), Callbacks (modal), Governance, Exports. | **Gate 2**: Multi-device screenshots (desktop/tablet), light/dark, English/Marathi text, keyboard audit notes, zero `alert()` or `prompt()`. |
| **Phase 3** | New Oversight Modules | Survey Explorer & Detail, Fraud & Integrity, Quality, Methodology, Consent Center, Audit Log, Campaigns, Surveyors, Health, Settings. | **Gate 3**: Every item in `COVERAGE_MATRIX.md` implemented or mocked with documented backend gap. |
| **Phase 4** | Hardening, Accessibility & Release | WCAG 2.2 AA certification, virtual scroll with 50,000 rows, Playwright E2E suite, CSP headers, XSS hostile string test suite, operator runbook. | **Gate 4**: Test, accessibility and performance reports complete; known defects zeroed or cataloged. |

---

## 2. Phase-by-Phase Detailed Breakdown

### Phase 1: Foundation, Security & Quality Base

#### 1.1 Dependency & Runtime Pinning
1. Pin Node.js runtime to `22.x` via `.nvmrc` and `engines` field in `admin-portal/package.json`.
2. Upgrade path: Ensure Angular CLI is on `^18.2.x` / `^19.x` with `@angular-devkit/build-angular`.
3. Strict Compiler Configuration: Update `tsconfig.json` with strict type checking:
   ```json
   {
     "compilerOptions": {
       "strict": true,
       "noImplicitAny": true,
       "strictNullChecks": true,
       "noImplicitReturns": true,
       "noFallthroughCasesInSwitch": true
     }
   }
   ```
4. Install and configure `@angular-eslint`:
   ```powershell
   npx ng add @angular-eslint/schematics
   ```

#### 1.2 Security Remediation: Authentication, Session & RBAC
1. **Remove Hardcoded Auto-Login**: Completely excise the auto-login block from [`AppComponent.ngOnInit()`](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/admin-portal/src/app/app.component.ts#L60-L66).
2. **Build Dedicated Login Route (`/login`)**:
   - Clean, accessible form with email, password, and tenant slug input.
   - Inline error feedback (invalid credentials, tenant not found, network unreachable).
   - Safe post-login redirect (navigates back to the previously attempted protected URL).
3. **Route Guards**:
   - `authGuard`: Inspects `authService.isAuthenticated()`. Redirects unauthenticated sessions to `/login`.
   - `roleGuard`: Accepts `allowedRoles: ('analyst' | 'supervisor' | 'admin')[]`. Enforces role permissions per Section 7 of specification.
4. **Token Lifecycle & Security**:
   - Move token handling to secure memory with automatic 401 interceptor refresh loop.
   - Listen to `window.addEventListener('storage')` to trigger synchronized multi-tab logout.
   - Implement an idle session timeout (15 minutes of inactivity prompts warning dialog; 20 minutes automatically terminates session).

#### 1.3 Typed API Client & Environment Abstraction
1. Create `src/environments/environment.ts` and `src/environments/environment.prod.ts` specifying `apiUrl`, `mockEnabled`, and `version`.
2. Establish a unified HTTP error mapping layer translating HTTP status codes (400, 401, 403, 404, 409, 429, 500) into typed domain errors.
3. Establish a standard request cancellation policy via `takeUntilDestroyed()`.

#### 1.4 Test Infrastructure Repair
1. Fix [`app.component.spec.ts`](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/admin-portal/src/app/app.component.spec.ts) to test actual component properties (`auth`, rendering of title, navbar links).
2. Add unit tests for `AuthService` and `authInterceptor` covering token injection, refresh retry, and logout.
3. Migrate test runner per ADR-006 to establish green baseline in CI.

---

### Phase 2: Design System & Core 5 Tabs Redesign

#### 2.1 Design System & Component Library (`src/app/shared/components/`)
Implement Section 8 Design Language:
- **Design Tokens (`src/styles/tokens.css`)**:
  - Primary Teal (`#0F766E` light / `#5EEAD4` dark).
  - Secondary Indigo (`#4338CA` light / `#A5B4FC` dark).
  - Surfaces: `#F7F9F8` / `#FFFFFF` (light), `#0B1412` / `#14211E` (dark).
  - Semantic Status: Relevant green (`#15803D`), off-topic red (`#B91C1C`), uncertain amber (`#B45309`).
  - Typography: Inter with Noto Sans Devanagari fallback; `lang="mr"` and `lang="hi"` tags on all vernacular strings.
  - Spacing scale: 4, 8, 12, 16, 24, 32px. Radius: 8px controls, 16px cards.
  - Density toggle: `data-density="comfortable"` vs `data-density="compact"`.
  - Motion tokens respecting `prefers-reduced-motion`.
- **Atomic Components**:
  - `AppShell`: Collapsible sidebar, topbar with campaign switcher, alert bell, user profile menu.
  - `DataTable`: Server-paging, multi-sort, column chooser, virtual scroll viewport.
  - `AudioPlayer`: Interactive HTML5 player with waveform canvas, playback rate controls (0.75x–2.0x), and sub-clip loop bounding.
  - `Dialog`: Accessible modal with `@angular/cdk/a11y` focus trap and escape key dismissal.
  - `StatusChip` & `RiskChip`: Text + icon pairings (never color alone).
  - `SkeletonLoader` & `EmptyState`: Contextual empty and loading states.

#### 2.2 Rebuild Core 5 Screens
1. **Executive Overview (`/dashboard`)**:
   - Add campaign switcher and date range picker.
   - Replace manual progress bars with Chart.js quota fulfillment and Indic WER charts.
   - Display FPC margin of error with explanatory tooltip and warning banners.
2. **Supervisor Review Queue (`/review`)**:
   - Real interactive audio player streaming clips directly from backend.
   - Side-by-side diarized context showing surveyor question and respondent answer.
   - Multi-field correction modal supporting `topic`, `sentiment`, and `relevance`.
   - Mandatory justification field with audit trail preview.
   - Quick keyboard shortcuts (`[1]` Confirm, `[2]` Edit, `[Space]` Play/Pause).
3. **Verification Callbacks Hub (`/callbacks`)**:
   - Accessible Angular CDK dialog replacing `window.prompt()`.
   - Disposition selector (Confirmed, Ghost Survey, Wrong Person, Unreachable, Busy).
   - Call attempt counter and masked phone number display.
4. **Campaign Governance (`/governance`)**:
   - Synchronize statutory 48h blackout state with backend GET endpoint.
   - Versioned taxonomy editor with semantic version tags and category deprecation.
   - Vernacular glossary editor with search, term editing, and CSV import/export.
5. **Verified Export Center (`/exports`)**:
   - Format cards (CSV, JSON, ODK) with date and booth filters.
   - Asynchronous export job indicator.
   - SHA-256 hash manifest verifier where users can verify downloaded files against audit receipts.

---

### Phase 3: New Oversight Modules & Dev Mock Architecture

#### 3.1 Dev Mock Interceptor Architecture (`src/app/core/mock/`)
To enable full frontend development without fabricating data in production:
1. `mock.interceptor.ts` intercepts HTTP requests when `environment.mockEnabled === true`.
2. Produces deterministic, non-fabricated mock responses matching the contracts specified in `BACKEND_GAPS.md`.
3. Displays a persistent non-intrusive banner in development:
   ```html
   <div class="dev-mock-banner">DEVELOPMENT MOCK ACTIVE — 4 ENDPOINTS AWAITING BACKEND INTEGRATION</div>
   ```
4. Completely excluded from production builds via Angular environment file replacement.

#### 3.2 Implementation Sequence for New Modules
1. **Survey Explorer & Detail**:
   - Server-paged table with multi-parameter filter drawer.
   - Detail view with Leaflet GPS map, accuracy radius, mock-location warning, diarized transcript, and hash verification.
2. **Fraud & Integrity Center**:
   - Multi-signal risk distribution (Low/Medium/High with icons).
   - Surveyor anomaly list, GPS drift heatmap, duplicate audio cluster viewer.
3. **Quality & Model Evaluation**:
   - Word Error Rate by language (Marathi, Hindi, English, Code-Switching) and acoustic noise.
   - Classification confusion matrix and P50–P99 latency distribution.
4. **Consent & Privacy Center**:
   - Consent vs. refusal rates, DPDP Act 2023 withdrawal processing queue, data purge proofs.
5. **Immutable Audit Log Viewer**:
   - Searchable, filterable ledger of supervisor corrections, audio access events, and export downloads.
6. **Campaigns, Surveyors & Health**:
   - Polling booth quota manager, surveyor team performance roster, AI pipeline health and tenant cost monitor.

---

### Phase 4: Hardening, Accessibility & Release

#### 4.1 Accessibility Standards (WCAG 2.2 AA)
1. Automated scan with `@axe-core/playwright` across every route in light and dark mode. Zero violations allowed.
2. Manual keyboard-only navigation walkthrough:
   - Visible focus indicators on all interactive controls.
   - Escape key dismisses modals and drawers; focus returns to the triggering button.
3. Screen reader landmarks (`role="main"`, `role="navigation"`, `role="region"`, `role="table"`).
4. Text contrast ratio: Minimum 4.5:1 for normal text, 3:1 for large headers and status chips.

#### 4.2 High-Scale Performance Hardening
1. Profile UI performance with 200 polling booths and 50,000 survey rows using CDK virtual scrolling.
2. Enforce bundle budgets: Main initial chunk `< 250 kB` gzipped; any component style `< 6 kB`.
3. Implement lazy-loaded feature modules (`loadComponent: () => import(...)`).

#### 4.3 Security & XSS Hardening
1. Configure strict Content Security Policy (CSP) headers in `index.html`:
   ```html
   <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; media-src 'self' blob:; img-src 'self' data: https://*.tile.openstreetmap.org;">
   ```
2. Automated XSS injection test suite submitting hostile transcript strings:
   ```
   <script>alert('xss')</script>
   <img src=x onerror=alert(1)>
   javascript:alert(1)
   ```
   Verify that all vernacular transcripts, glossary items, and supervisor notes are safely encoded.

---

## 3. Gate Checklist & Approvals

- [x] **Gate 0: Phase 0 Verification & Plan**
  - [x] Baseline commands reproduced and recorded with exact exit codes.
  - [x] Complete route, component, service, and API inventory.
  - [x] All backend gaps documented in `BACKEND_GAPS.md`.
  - [x] ADRs 001 through 007 authored and cross-referenced.
  - [x] `PORTAL_VERIFICATION.md` and `COVERAGE_MATRIX.md` created.
- [ ] **Gate 1: Foundation, Security & Quality Base**
  - [ ] Node 22 pinned, Angular upgrade completed.
  - [ ] Hardcoded auto-login removed; `/login` and guards active.
  - [ ] Broken spec repaired; unit test suite green.
- [ ] **Gate 2: Design System & Core 5 Tabs Redesign**
  - [ ] Screenshots in light & dark, desktop & tablet.
  - [ ] Zero `alert()` or `prompt()` calls remaining in source.
  - [ ] Real HTML5 audio player integrated.
- [ ] **Gate 3: New Modules Complete or Mocked**
  - [ ] All rows in `COVERAGE_MATRIX.md` implemented or flagged with dev mock.
- [ ] **Gate 4: Hardening & Final Release Sign-Off**
  - [ ] WCAG 2.2 AA audit passed.
  - [ ] Virtual scroll performance validated at 50,000 rows.
  - [ ] Security scan and XSS tests green.

