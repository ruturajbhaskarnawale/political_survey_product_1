import { HttpErrorResponse } from '@angular/common/http';

export interface ApiErrorDetail {
  field?: string;
  message: string;
  code?: string;
}

export class AppApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details: ApiErrorDetail[];
  public readonly requestId?: string;
  public readonly timestamp: string;

  constructor(
    message: string,
    status: number = 500,
    code: string = 'UNKNOWN_ERROR',
    details: ApiErrorDetail[] = [],
    requestId?: string
  ) {
    super(message);
    this.name = 'AppApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
    this.timestamp = new Date().toISOString();
  }
}

export function mapHttpError(error: unknown): AppApiError {
  if (error instanceof AppApiError) {
    return error;
  }

  if (error instanceof HttpErrorResponse) {
    const requestId = error.headers.get('X-Request-ID') || undefined;

    if (error.status === 0) {
      return new AppApiError(
        'Unable to connect to field survey backend service. Please check your network connection.',
        0,
        'NETWORK_DISCONNECTED',
        [],
        requestId
      );
    }

    if (error.status === 401) {
      return new AppApiError(
        'Authentication required or session expired. Please sign in again.',
        401,
        'UNAUTHORIZED',
        [],
        requestId
      );
    }

    if (error.status === 403) {
      const detailMsg = typeof error.error?.detail === 'string' 
        ? error.error.detail 
        : 'Access denied: You do not have permission to perform this administrative action.';
      
      const isBlackout = detailMsg.toLowerCase().includes('blackout') || detailMsg.toLowerCase().includes('silent period');
      return new AppApiError(
        detailMsg,
        403,
        isBlackout ? 'ELECTION_BLACKOUT_ACTIVE' : 'FORBIDDEN',
        [],
        requestId
      );
    }

    if (error.status === 404) {
      return new AppApiError(
        typeof error.error?.detail === 'string' ? error.error.detail : 'The requested resource was not found.',
        404,
        'NOT_FOUND',
        [],
        requestId
      );
    }

    if (error.status === 422) {
      const pydanticErrors: ApiErrorDetail[] = Array.isArray(error.error?.detail)
        ? error.error.detail.map((d: any) => ({
            field: Array.isArray(d.loc) ? d.loc.join('.') : undefined,
            message: d.msg || 'Invalid parameter',
            code: d.type
          }))
        : [];
      return new AppApiError(
        'Validation failed for submitted data. Please review highlighted fields.',
        422,
        'VALIDATION_FAILED',
        pydanticErrors,
        requestId
      );
    }

    if (error.status === 429) {
      return new AppApiError(
        'Rate limit reached. Please slow down requests to avoid survey service throttling.',
        429,
        'RATE_LIMITED',
        [],
        requestId
      );
    }

    const message = typeof error.error?.detail === 'string' 
      ? error.error.detail 
      : error.message || 'An unexpected backend server error occurred.';
    
    return new AppApiError(
      message,
      error.status,
      'SERVER_ERROR',
      [],
      requestId
    );
  }

  return new AppApiError(
    error instanceof Error ? error.message : 'An unknown client error occurred.',
    500,
    'CLIENT_ERROR'
  );
}

