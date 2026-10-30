import { inject } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { AuthService } from './auth.service';
import { UserRole } from '../api/api.models';

export const authGuard: CanActivateFn = (route: ActivatedRouteSnapshot, state: RouterStateSnapshot) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isAuthenticated()) {
    return true;
  }

  // Preserve intended destination for safe post-login redirection
  authService.setRedirectUrl(state.url);
  return router.createUrlTree(['/login']);
};

export const roleGuard = (allowedRoles: UserRole[]): CanActivateFn => {
  return (route: ActivatedRouteSnapshot, state: RouterStateSnapshot) => {
    const authService = inject(AuthService);
    const router = inject(Router);

    if (!authService.isAuthenticated()) {
      authService.setRedirectUrl(state.url);
      return router.createUrlTree(['/login']);
    }

    if (authService.hasRole(allowedRoles)) {
      return true;
    }

    // Role unauthorized: redirect to executive overview with permission notice
    console.warn(`Access denied for role '${authService.userRole()}' to route '${state.url}'. Required: ${allowedRoles.join(', ')}`);
    return router.createUrlTree(['/dashboard'], { queryParams: { error: 'permission_denied' } });
  };
};

