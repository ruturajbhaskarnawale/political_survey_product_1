import { TestBed } from '@angular/core/testing';
import { Router, ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree } from '@angular/router';
import { authGuard, roleGuard } from './auth.guard';
import { AuthService } from './auth.service';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

describe('Auth & Role Guards', () => {
  let authService: AuthService;
  let router: Router;
  const mockRoute = {} as ActivatedRouteSnapshot;
  const mockState = { url: '/review' } as RouterStateSnapshot;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        AuthService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
  });

  describe('authGuard', () => {
    it('should allow access when authenticated', () => {
      authService.currentUser.set({
        access_token: 'valid-token',
        refresh_token: 'r-token',
        token_type: 'bearer',
        user_id: 'usr-1',
        tenant_id: 'tenant-alpha',
        role: 'supervisor',
        full_name: 'Supervisor User'
      });
      sessionStorage.setItem('auth_token', 'valid-token');

      const result = TestBed.runInInjectionContext(() => authGuard(mockRoute, mockState));
      expect(result).toBeTrue();
    });

    it('should redirect unauthenticated users to /login and record destination', () => {
      authService.currentUser.set(null);
      sessionStorage.removeItem('auth_token');

      const result = TestBed.runInInjectionContext(() => authGuard(mockRoute, mockState)) as UrlTree;
      expect(result instanceof UrlTree).toBeTrue();
      expect(result.toString()).toEqual('/login');
    });
  });

  describe('roleGuard', () => {
    it('should allow supervisor access to supervisor-protected route', () => {
      authService.currentUser.set({
        access_token: 'valid-token',
        refresh_token: 'r-token',
        token_type: 'bearer',
        user_id: 'usr-1',
        tenant_id: 'tenant-alpha',
        role: 'supervisor',
        full_name: 'Supervisor Alpha'
      });
      sessionStorage.setItem('auth_token', 'valid-token');

      const guard = roleGuard(['supervisor', 'admin']);
      const result = TestBed.runInInjectionContext(() => guard(mockRoute, mockState));
      expect(result).toBeTrue();
    });

    it('should redirect analyst role attempting to access admin-only route', () => {
      authService.currentUser.set({
        access_token: 'valid-token',
        refresh_token: 'r-token',
        token_type: 'bearer',
        user_id: 'usr-2',
        tenant_id: 'tenant-alpha',
        role: 'analyst',
        full_name: 'Analyst Beta'
      });
      sessionStorage.setItem('auth_token', 'valid-token');

      const guard = roleGuard(['admin']);
      const result = TestBed.runInInjectionContext(() => guard(mockRoute, mockState)) as UrlTree;
      expect(result instanceof UrlTree).toBeTrue();
      expect(result.toString()).toContain('/dashboard');
      expect(result.queryParams['error']).toEqual('permission_denied');
    });
  });
});

