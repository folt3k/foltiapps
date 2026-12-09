import {
  HttpContextToken,
  HttpErrorResponse,
  HttpEvent,
  HttpHandlerFn,
  HttpRequest,
  HttpStatusCode,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, Observable, of, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth.service';
import { AuthStore } from '../auth/auth.store';

export const AUTH_RETRIED = new HttpContextToken<boolean>(() => false);

export function authInterceptor(
  req: HttpRequest<unknown>,
  next: HttpHandlerFn,
): Observable<HttpEvent<unknown>> {
  if (!isApiRequest(req) || isAuthRequest(req)) {
    return next(req);
  }

  const auth = inject(AuthService);
  const store = inject(AuthStore);

  const ready$ = auth.isExpiringSoon(Date.now())
    ? auth.refresh().pipe(
        catchError((error: unknown) => {
          if (isSessionRejected(error)) {
            auth.expireSession();
          }
          return throwError(() => error);
        }),
      )
    : of(store.accessToken());

  return ready$.pipe(
    switchMap((token) =>
      next(withBearer(req, token)).pipe(
        catchError((error: unknown) => {
          if (
            !(error instanceof HttpErrorResponse) ||
            error.status !== HttpStatusCode.Unauthorized ||
            req.context.get(AUTH_RETRIED)
          ) {
            return throwError(() => error);
          }
          return auth.refresh().pipe(
            catchError((refreshError: unknown) => {
              if (isSessionRejected(refreshError)) {
                auth.expireSession();
                return throwError(() => error);
              }
              return throwError(() => refreshError);
            }),
            switchMap((freshToken) => {
              const retried = req.clone({ context: req.context.set(AUTH_RETRIED, true) });
              return next(withBearer(retried, freshToken));
            }),
          );
        }),
      ),
    ),
  );
}

function isSessionRejected(error: unknown): boolean {
  return (
    error instanceof HttpErrorResponse &&
    (error.status === HttpStatusCode.Unauthorized || error.status === HttpStatusCode.Forbidden)
  );
}

function withBearer(req: HttpRequest<unknown>, token: string | null): HttpRequest<unknown> {
  return token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
}

function isApiRequest(req: HttpRequest<unknown>): boolean {
  return req.url.startsWith(`${environment.apiUrl}/`);
}

function isAuthRequest(req: HttpRequest<unknown>): boolean {
  return req.url.startsWith(`${environment.apiUrl}/auth/`);
}
