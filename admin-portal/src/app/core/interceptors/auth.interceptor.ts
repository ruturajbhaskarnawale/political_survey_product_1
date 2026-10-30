import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const token = authService.getToken();

  let authReq = req;
  if (token && !req.headers.has('Authorization')) {
    authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  return next(authReq).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        // Do not attempt refresh on login or refresh endpoint failures
        if (req.url.includes('/auth/login') || req.url.includes('/auth/refresh')) {
          return throwError(() => error);
        }

        return authService.refreshToken().pipe(
          switchMap(newSession => {
            if (newSession && newSession.access_token) {
              const retriedReq = req.clone({
                setHeaders: {
                  Authorization: `Bearer ${newSession.access_token}`
                }
              });
              return next(retriedReq);
            }
            authService.logout('Session expired, please log in again.');
            return throwError(() => error);
          }),
          catchError(refreshErr => {
            authService.logout('Session refresh expired.');
            return throwError(() => refreshErr);
          })
        );
      }
      return throwError(() => error);
    })
  );
};
