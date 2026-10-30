import { HttpInterceptorFn } from '@angular/common/http';

export const requestIdInterceptor: HttpInterceptorFn = (req, next) => {
  const requestId = generateUUID();
  const cloned = req.clone({
    setHeaders: {
      'X-Request-ID': requestId
    }
  });
  return next(cloned);
};

function generateUUID(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'req-' + Math.random().toString(36).substring(2, 15) + '-' + Date.now().toString(36);
}

