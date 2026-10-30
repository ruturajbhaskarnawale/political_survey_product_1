# Environment Configuration & Deployment Guide

**Application**: `admin-portal`  
**Framework**: Angular 18 (Standalone Components, Signals, ESBuild Application Builder)  
**Target Node Runtime**: Node.js `>=20.0.0` (LTS v22.14.0 tested and pinned in `.nvmrc`)  

---

## 1. Environment Configurations

Configuration is handled via build-time file replacements in `angular.json` through `src/environments/environment.model.ts`:

### 1.1 Development Environment (`src/environments/environment.ts`)
```typescript
export const environment: AppEnvironment = {
  production: false,
  apiUrl: 'http://127.0.0.1:8000/api/v1',
  mockEnabled: true,
  tokenRefreshIntervalMs: 14 * 60 * 1000, // 14 minutes
  idleTimeoutMinutes: 20,
  idleWarningMinutes: 15,
  version: '1.0.0-dev'
};
```
- **Mock Interceptor**: Active (`mockEnabled: true`). Endpoints awaiting backend implementation are served with realistic synthetic test data and marked with the `⚡ Dev Mock Active` banner.

### 1.2 Production Environment (`src/environments/environment.prod.ts`)
```typescript
export const environment: AppEnvironment = {
  production: true,
  apiUrl: '/api/v1',
  mockEnabled: false,
  tokenRefreshIntervalMs: 14 * 60 * 1000,
  idleTimeoutMinutes: 20,
  idleWarningMinutes: 15,
  version: '1.0.0'
};
```
- **Strict Data Integrity**: `mockEnabled: false`. The mock interceptor is completely bypassed. Release builds connect strictly to the authoritative backend API.

---

## 2. Content Security Policy (CSP) Directives

The production CSP is enforced via `<meta http-equiv="Content-Security-Policy">` in `src/index.html`:

```http
default-src 'self';
script-src 'self';
style-src 'self' 'unsafe-inline';
media-src 'self' blob:;
img-src 'self' data: https://*.tile.openstreetmap.org;
connect-src 'self' http://127.0.0.1:8000 http://localhost:8000;
```

- **Disallows**: Inline script execution (`unsafe-eval`, inline `<script>` tags), untrusted third-party trackers, unverified external fonts.
- **Permits**: First-party APIs, OpenStreetMap privacy-safe tile CDN, and in-memory audio `blob:` URLs for waveform scrubbing.

---

## 3. Build & Verification Commands

All commands are validated for Windows PowerShell:

```powershell
# 1. Install dependencies
npm ci

# 2. Run Karma unit test suite (Headless Chrome)
$env:CHROME_BIN = "C:\Program Files\Google\Chrome\Application\chrome.exe"
npx ng test --no-watch --browsers=ChromeHeadless

# 3. Production build with strict bundle budgets
npm run build:prod

# 4. Playwright End-to-End Critical Flows Suite
$env:NODE_PATH = "C:\Users\rutur\AppData\Roaming\npm\node_modules\omniroute\node_modules"
node audit/portal/e2e_critical_flows.js
```

---

## 4. Production Deployment Topology

1. **Static Build Output**: Generates to `dist/admin-portal/browser/`.
2. **Reverse Proxy Configuration (Nginx / Cloudflare)**:
   - Root `/` serves `dist/admin-portal/browser/` with `try_files $uri $uri/ /index.html;`.
   - `/api/v1/` proxies to backend API service.
   - Cache Headers: Static chunk assets (`*.js`, `*.css`) served with `Cache-Control: public, max-age=31536000, immutable`.
   - `index.html` served with `Cache-Control: no-cache`.

