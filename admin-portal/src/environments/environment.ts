import { AppEnvironment } from './environment.model';

export const environment: AppEnvironment = {
  production: false,
  apiUrl: 'http://127.0.0.1:8000/api/v1',
  mockEnabled: false,
  tokenRefreshIntervalMs: 14 * 60 * 1000,
  idleTimeoutMinutes: 20,
  idleWarningMinutes: 15,
  version: '1.0.0-dev'
};
