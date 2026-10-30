export interface AppEnvironment {
  production: boolean;
  apiUrl: string;
  mockEnabled: boolean;
  tokenRefreshIntervalMs: number;
  idleTimeoutMinutes: number;
  idleWarningMinutes: number;
  version: string;
}

