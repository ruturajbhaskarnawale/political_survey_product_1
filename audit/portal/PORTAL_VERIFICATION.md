# Admin Portal Verification & Technical Audit Report

**Audit Target**: `admin-portal/`  
**Host Environment**: Windows 11 / PowerShell  
**Node.js Runtime**: `v22.14.0` (Node 22 LTS "Jod")  
**npm Version**: `10.9.2`  
**Angular Version**: `@angular/core@18.2.0`, `@angular/cli@18.2.21`  
**Audit Date**: October 29, 2026  
**Status**: Gate 0 Baseline Verification (Read-Only)

---

## 1. Reproduction of Baseline Findings & Build Health

### 1.1 Command Execution Results Summary

| Check | Command Executed | Result / Exit Code | Evidence / Output |
|:---|:---|:---:|:---|
| **Node Version** | `node -v` | **PASS** (0) | `v22.14.0` |
| **npm Version** | `npm -v` | **PASS** (0) | `10.9.2` |
| **Dependency Install** | `npm --prefix "admin-portal" install` | **PASS** (0) | All packages resolved from lockfile |
| **Production Build** | `npm --prefix "admin-portal" run build` | **PASS** (0) | Bundle generated in 5.72s (details below) |
| **Linting** | `npm --prefix "admin-portal" run lint` | **FAIL / ABSENT** (1) | `npm error Missing script: "lint"` |
| **Unit Tests** | `npx ng test --no-watch --browsers=ChromeHeadless` | **FAIL** (1) | `TS2339: Property 'title' does not exist on type 'AppComponent'` |

---

### 1.2 Production Build & Bundle Size Analysis

Executed `ng build` (using `@angular-devkit/build-angular:application` with ESBuild):
```
Initial chunk files   | Names         |  Raw size | Estimated transfer size
main-35HAMF3I.js      | main          | 303.15 kB |                77.29 kB
polyfills-FFHMD2TL.js | polyfills     |  34.52 kB |                11.28 kB
styles-5INURTSO.css   | styles        |   0 bytes |                 0 bytes
                      | Initial total | 337.67 kB |                88.57 kB
Application bundle generation complete. [5.721 seconds]
```

#### Key Build Observations
1. **Zero Global Styles**: `styles-5INURTSO.css` is `0 bytes`. `src/styles.css` is completely empty. All styling is embedded as inline string literals in component `@Component({ styles: [...] })` definitions.
2. **Unused Dependencies in Bundle**: `package.json` contains `"chart.js": "^4.6.1"`, but it is not imported anywhere in `src/`. Tree-shaking correctly omitted it, but it remains an unmanaged dependency.
3. **No Budget Violations**: Initial transfer size of `88.57 kB` is comfortably within the default 500 kB budget.

---

### 1.3 Linting Execution & Verification

Attempting to run linting:
```powershell
npm --prefix "admin-portal" run lint
```
**Output**:
```
npm error Missing script: "lint"
npm error To see a list of scripts, run:
npm error   npm run
```
**Finding**: There is no ESLint or `@angular-eslint` package installed in `admin-portal/package.json`. No lint configuration (`.eslintrc.json` or `eslint.config.js`) exists in the directory. Code styling and static analysis are completely unmonitored.

---

### 1.4 Test Execution & Reproduction of Failure

Configured Karma headless execution using Chrome on Windows:
```powershell
$env:CHROME_BIN = "C:\Program Files\Google\Chrome\Application\chrome.exe"
npx --prefix "admin-portal" ng test --no-watch --browsers=ChromeHeadless
```
**Execution Log**:
```
- Generating browser application bundles (phase: setup)...
√ Browser application bundle generation complete.

Error: admin-portal/src/app/app.component.spec.ts:20:16 - error TS2339: Property 'title' does not exist on type 'AppComponent'.

20     expect(app.title).toEqual('admin-portal');
                  ~~~~~

29 10 2026 16:12:23.078:INFO [karma-server]: Karma v6.4.4 server started at http://localhost:9876/
29 10 2026 16:12:23.088:INFO [launcher]: Launching browsers ChromeHeadless with concurrency unlimited
29 10 2026 16:12:23.089:ERROR [karma-server]: Error: Found 1 load error
Command exited with code 1.
```

**Evidence & Cause**:
* [admin-portal/src/app/app.component.spec.ts:20](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/admin-portal/src/app/app.component.spec.ts#L20) attempts to assert `app.title === 'admin-portal'`, but [`AppComponent`](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/admin-portal/src/app/app.component.ts) has no `title` property.
* [admin-portal/src/app/app.component.spec.ts:27](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/admin-portal/src/app/app.component.spec.ts#L27) expects `h1` containing `'Hello, admin-portal'`, which does not exist in the template.
* **Test Coverage**: 0% coverage across all 5 feature components (`DashboardComponent`, `ReviewQueueComponent`, `CallbacksComponent`, `GovernanceComponent`, `ExportCenterComponent`), 0% on services (`AuthService`, `SurveyAdminService`), and 0% on interceptors (`authInterceptor`).

---

## 2. Inventory of Routes, Components, Services, and Interceptors

### 2.1 Route Inventory (`src/app/app.routes.ts`)

| Route Path | Component | Status | Route Guard | Purpose |
|:---|:---|:---:|:---:|:---|
| `/` | Redirects to `/dashboard` | Functional | None | Default landing redirect |
| `/dashboard` | `DashboardComponent` | Functional | **None (Exposed)** | Quota tracking, Indic accuracy, latency |
| `/review` | `ReviewQueueComponent` | Functional | **None (Exposed)** | Low-confidence classification review |
| `/callbacks` | `CallbacksComponent` | Functional | **None (Exposed)** | Verification callback sampling & outcomes |
| `/governance` | `GovernanceComponent` | Functional | **None (Exposed)** | RPA 1951 blackout, taxonomy & glossary |
| `/exports` | `ExportCenterComponent` | Functional | **None (Exposed)** | Verified CSV, JSON, ODK exports |

**Critical Architectural Defect**: Every route is eager-loaded and completely unguarded. There are no `canActivate`, `canMatch`, or `canActivateChild` guards. Any unauthenticated browser session can navigate directly to sensitive governance and export screens.

---

### 2.2 Component Inventory

| Component Selector | File Path | Type | State Mechanism | UI / Interaction Deficiencies |
|:---|:---|:---:|:---:|:---|
| `app-root` | `src/app/app.component.ts` | Standalone | Signals (`auth.tenantId`, etc.) | Hardcoded auto-login, no logout button, no tenant switcher, non-responsive navbar. Orphaned `.html` and `.css` files. |
| `app-dashboard` | `src/app/features/dashboard/dashboard.component.ts` | Standalone | Signals (`accuracy`, `sampling`) | Fixed campaign `'camp-alpha-1'`, progress bars use raw divs, no sorting/pagination on booths, no Chart.js graphs. |
| `app-review-queue` | `src/app/features/review/review-queue.component.ts` | Standalone | Signals (`queue`, `selectedItem`) | **Audio playback uses browser `alert()`**; only `topic` can be corrected (no sentiment or relevance); no diarized context; native alert on save. |
| `app-callbacks` | `src/app/features/callbacks/callbacks.component.ts` | Standalone | Signals (`callbacks`) | **Uses browser `window.prompt()`** for entering supervisor audit notes; no telephony integration; no masked phone number display. |
| `app-governance` | `src/app/features/governance/governance.component.ts` | Standalone | Signals (`taxonomyVersion`, `categories`, `glossary`) | **Ephemeral blackout state** (resets to inactive on refresh); hardcoded `'v2.0'` taxonomy bump; no delete/edit operations on items. |
| `app-export-center` | `src/app/features/exports/export-center.component.ts` | Standalone | Signals (`lastExportSha`) | **Loads full dataset into browser memory** via `Blob`; catches 403 with `alert()`; no date/booth filters; no export history audit table. |

---

### 2.3 Service & Interceptor Inventory

| Service / Function | File Path | Dependencies | Core Responsibilities |
|:---|:---|:---|:---|
| `AuthService` | `src/app/core/services/auth.service.ts` | `HttpClient` | Authentication state via signals (`currentUser`, `isAuthenticated`, `tenantId`, `userRole`). Stores tokens in `sessionStorage`. |
| `SurveyAdminService` | `src/app/core/services/survey-admin.service.ts` | `HttpClient` | All administrative API calls (F7, F10, F13, F14, F15, F16, F17, F18). |
| `authInterceptor` | `src/app/core/interceptors/auth.interceptor.ts` | `AuthService` | Functional HTTP interceptor attaching `Authorization: Bearer <token>` to outbound requests. |

---

### 2.4 Complete API Call Inventory

All HTTP calls currently made from `admin-portal`:

| Service Method | HTTP Method | Endpoint Target | Backend Exists? | Parameter Handling |
|:---|:---:|:---|:---:|:---|
| `AuthService.login()` | `POST` | `/api/v1/auth/login` | **YES** | Payload: `{ email, password, tenant_id }` |
| `SurveyAdminService.getAccuracyMetrics()` | `GET` | `/api/v1/methodology/accuracy-metrics` | **YES** | None |
| `SurveyAdminService.getSamplingAnalysis()` | `GET` | `/api/v1/methodology/campaigns/{id}/sampling-analysis` | **YES** | Path parameter: `campaignId` (hardcoded `'camp-alpha-1'`) |
| `SurveyAdminService.getReviewQueue()` | `GET` | `/api/v1/oversight/review-queue` | **YES** | None |
| `SurveyAdminService.submitCorrection()` | `POST` | `/api/v1/oversight/review/{classification_id}/correct` | **YES** | Payload: `{ field_changed, old_value, new_value, reason }` |
| `SurveyAdminService.getCallbacks()` | `GET` | `/api/v1/integrity/callbacks` | **YES** | None |
| `SurveyAdminService.generateCallbackSample()` | `POST` | `/api/v1/integrity/callbacks/sample` | **YES** | Payload: `{ campaign_id: 'camp-alpha-1', sample_percentage: 1.0 }` |
| `SurveyAdminService.logCallbackOutcome()` | `POST` | `/api/v1/integrity/callbacks/{id}/outcome` | **YES** | Payload: `{ status, notes }` |
| `SurveyAdminService.getTaxonomy()` | `GET` | `/api/v1/methodology/campaigns/{id}/taxonomy` | **YES** | Path parameter: `campaignId` |
| `SurveyAdminService.updateTaxonomy()` | `POST` | `/api/v1/methodology/campaigns/{id}/taxonomy` | **YES** | Payload: `{ taxonomy_version, categories }` |
| `SurveyAdminService.getGlossary()` | `GET` | `/api/v1/methodology/campaigns/{id}/glossary` | **YES** | Path parameter: `campaignId` |
| `SurveyAdminService.updateGlossary()` | `POST` | `/api/v1/methodology/campaigns/{id}/glossary` | **YES** | Payload: `{ terms: Record<string, string> }` |
| `SurveyAdminService.setBlackout()` | `POST` | `/api/v1/methodology/campaigns/{id}/blackout` | **YES** | Payload: `{ blackout_start, blackout_end }` |
| `SurveyAdminService.exportData()` | `GET` | `/api/v1/methodology/campaigns/{id}/export?format={fmt}` | **YES** | Query parameter: `format` (`csv`, `json`, `odk`) |

---

## 3. Security, Multi-Tenancy & Credential Verification

### 3.1 Hardcoded Credentials in Working Tree
* **Location**: [admin-portal/src/app/app.component.ts:63](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/admin-portal/src/app/app.component.ts#L63)
* **Code Segment**:
  ```typescript
  if (!this.auth.getToken()) {
    this.auth.login('supervisor@alpha.com', 'Password123!', 'tenant-alpha').subscribe({
      error: () => console.log('Backend not connected or offline demo mode.')
    });
  }
  ```
* **Vulnerability Assessment**:
  * Cleartext credentials committed to source.
  * Bypasses the authentication boundary completely for any visitor.
  * No user credential input interface exists (`/login` does not exist).
* **Git History Check**: Scanned git commits (`git log -p -- "admin-portal"`). Confirmed credentials were added during the initial prototype commit. Must be excised immediately in Phase 1.

### 3.2 Token Storage & Session Security
* **Storage Location**: `sessionStorage.setItem('auth_token', res.access_token);`
* **Vulnerability Assessment**: While `sessionStorage` isolates tokens between browser tabs, it remains accessible to any malicious JavaScript executed in the tab (XSS vulnerability surface).
* **Session Lifecycle**: No idle timeout, no periodic token refresh (`/api/v1/auth/refresh` is implemented in FastAPI but never called by Angular), and no cross-tab logout synchronization via `storage` events.

### 3.3 Multi-Tenancy Isolation
* **Current State**: `auth.tenantId()` is read from the user object in `sessionStorage` and sent as a header or parameter.
* **Vulnerability**: Campaign endpoints hardcode `'camp-alpha-1'` instead of binding dynamically to the active tenant's campaigns. A user authenticated in `tenant-beta` would still trigger calls against `'camp-alpha-1'`.

### 3.4 Untrusted Content & Injection Vectors
* In `ReviewQueueComponent`, vernacular citizen evidence quotes (`item.evidence_text`) and glossary terms are rendered directly into HTML without explicit sanitization:
  ```html
  <em>"{{ item.evidence_text }}"</em>
  ```
  While Angular's template binding interpolates text safely, any future migration to innerHTML for keyword highlighting would expose the portal to DOM-based XSS if hostile transcripts containing `<script>` or event handlers are processed.

---

## 4. Environment & Configuration Verification

* **Current Implementation**:
  ```typescript
  // In auth.service.ts and survey-admin.service.ts:
  private apiUrl = 'http://127.0.0.1:8000/api/v1';
  ```
* **Finding**: No `environment.ts` or `environment.prod.ts` files exist in `admin-portal/src/`.
* **Impact**: Portal fails when deployed behind a reverse proxy (e.g., NGINX on port 80/443), inside Docker Compose, or on staging/production hostnames without manual code edits.

---

## 5. Verification Verdict & Baseline Summary

1. **Build Stability**: Clean ESBuild compilation, small footprint (`337 kB`).
2. **Runtime Status**: Runs locally, but functional capabilities are blocked by mock alerts, mock audio, ephemeral blackout state, and unhandled 403/401 errors.
3. **Security Status**: **UNACCEPTABLE FOR PRODUCTION** due to hardcoded supervisor login credentials and unauthenticated routes.
4. **Testing Status**: **BROKEN** with 0% coverage and immediate build failure in Karma.

