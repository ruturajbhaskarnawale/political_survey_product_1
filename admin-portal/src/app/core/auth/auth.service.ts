import { Injectable, signal, computed, inject, NgZone, OnDestroy } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap, catchError, throwError, of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoginResponse, UserRole } from '../api/api.models';
import { mapHttpError, AppApiError } from '../api/api-error';

const TOKEN_KEY = 'auth_token';
const REFRESH_TOKEN_KEY = 'auth_refresh_token';
const USER_KEY = 'auth_user';
const REDIRECT_URL_KEY = 'auth_redirect_url';
const LOGOUT_EVENT_KEY = 'auth_logout_broadcast';

@Injectable({
  providedIn: 'root'
})
export class AuthService implements OnDestroy {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly ngZone = inject(NgZone);

  // Reactive state signals
  readonly currentUser = signal<LoginResponse | null>(this.getStoredUser());
  readonly isAuthenticated = computed(() => this.currentUser() !== null && !!this.getToken());
  readonly userRole = computed<UserRole>(() => this.currentUser()?.role || 'surveyor');
  readonly tenantId = computed<string>(() => this.currentUser()?.tenant_id || '');
  readonly isIdleWarning = signal<boolean>(false);

  private idleTimer: any = null;
  private warningTimer: any = null;
  private refreshTimer: any = null;
  private readonly storageListener = (event: StorageEvent) => this.handleStorageEvent(event);
  private readonly activityListener = () => this.resetIdleTimers();

  constructor() {
    this.initMultiTabSync();
    this.initIdleTracking();
    if (this.isAuthenticated()) {
      this.scheduleTokenRefresh();
    }
  }

  ngOnDestroy(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', this.storageListener);
      window.removeEventListener('mousemove', this.activityListener);
      window.removeEventListener('keydown', this.activityListener);
      window.removeEventListener('click', this.activityListener);
    }
    this.clearTimers();
  }

  login(email: string, password: string, tenantId: string = ''): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${environment.apiUrl}/auth/login`, {
      email,
      password,
      tenant_id: tenantId
    }).pipe(
      tap(res => {
        this.saveSession(res);
        this.currentUser.set(res);
        this.scheduleTokenRefresh();
        this.resetIdleTimers();

        // Redirect to intended route or default dashboard
        const redirectUrl = sessionStorage.getItem(REDIRECT_URL_KEY) || '/dashboard';
        sessionStorage.removeItem(REDIRECT_URL_KEY);
        this.router.navigateByUrl(redirectUrl);
      }),
      catchError(err => throwError(() => mapHttpError(err)))
    );
  }

  refreshToken(): Observable<LoginResponse | null> {
    const refresh = this.getRefreshToken();
    if (!refresh) {
      this.logout('No refresh token available');
      return of(null);
    }

    return this.http.post<LoginResponse>(`${environment.apiUrl}/auth/refresh`, {
      refresh_token: refresh
    }).pipe(
      tap(res => {
        this.saveSession(res);
        this.currentUser.set(res);
        this.scheduleTokenRefresh();
      }),
      catchError(err => {
        this.logout('Session refresh expired');
        return throwError(() => mapHttpError(err));
      })
    );
  }

  logout(reason: string = 'User initiated logout'): void {
    this.clearTimers();
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(REDIRECT_URL_KEY);
    this.currentUser.set(null);
    this.isIdleWarning.set(false);

    // Broadcast logout across tabs
    try {
      localStorage.setItem(LOGOUT_EVENT_KEY, Date.now().toString());
    } catch {
      // Storage unavailable in private browsing
    }

    this.router.navigate(['/login'], { queryParams: { reason } });
  }

  setRedirectUrl(url: string): void {
    sessionStorage.setItem(REDIRECT_URL_KEY, url);
  }

  getToken(): string | null {
    return sessionStorage.getItem(TOKEN_KEY);
  }

  getRefreshToken(): string | null {
    return sessionStorage.getItem(REFRESH_TOKEN_KEY);
  }

  hasRole(allowedRoles: UserRole[]): boolean {
    const role = this.userRole();
    return allowedRoles.includes(role);
  }

  private saveSession(res: LoginResponse): void {
    sessionStorage.setItem(TOKEN_KEY, res.access_token);
    sessionStorage.setItem(REFRESH_TOKEN_KEY, res.refresh_token || '');
    sessionStorage.setItem(USER_KEY, JSON.stringify(res));
  }

  private getStoredUser(): LoginResponse | null {
    const raw = sessionStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  private initMultiTabSync(): void {
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', this.storageListener);
    }
  }

  private handleStorageEvent(event: StorageEvent): void {
    if (event.key === LOGOUT_EVENT_KEY) {
      this.ngZone.run(() => {
        this.logout('Logged out from another tab');
      });
    }
  }

  private initIdleTracking(): void {
    if (typeof window !== 'undefined') {
      window.addEventListener('mousemove', this.activityListener);
      window.addEventListener('keydown', this.activityListener);
      window.addEventListener('click', this.activityListener);
      this.resetIdleTimers();
    }
  }

  private resetIdleTimers(): void {
    if (!this.isAuthenticated()) return;
    this.clearTimers();

    const warnMs = environment.idleWarningMinutes * 60 * 1000;
    const timeoutMs = environment.idleTimeoutMinutes * 60 * 1000;

    this.warningTimer = setTimeout(() => {
      this.ngZone.run(() => this.isIdleWarning.set(true));
    }, warnMs);

    this.idleTimer = setTimeout(() => {
      this.ngZone.run(() => this.logout('Session timed out due to inactivity'));
    }, timeoutMs);
  }

  private scheduleTokenRefresh(): void {
    if (this.refreshTimer) clearTimeout(this.refreshTimer);
    this.refreshTimer = setTimeout(() => {
      this.refreshToken().subscribe({
        error: () => console.warn('Silent token refresh failed, user will be prompted on next 401.')
      });
    }, environment.tokenRefreshIntervalMs);
  }

  private clearTimers(): void {
    if (this.idleTimer) clearTimeout(this.idleTimer);
    if (this.warningTimer) clearTimeout(this.warningTimer);
    if (this.refreshTimer) clearTimeout(this.refreshTimer);
  }
}

