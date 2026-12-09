import { DOCUMENT, inject, Service } from '@angular/core';
import { Router } from '@angular/router';
import {
  catchError,
  defer,
  finalize,
  firstValueFrom,
  map,
  Observable,
  of,
  shareReplay,
  switchMap,
  tap,
  throwError,
} from 'rxjs';
import { CurrentUserDto } from '@api';
import { CurrentUserService } from '../current-user/current-user.service';
import { AuthApiService } from './auth-api.service';
import { AuthStore } from './auth.store';
import { GoogleIdentityService } from './google-identity.service';
import { LOGIN_PATH } from './login-path';

const REFRESH_LOCK_NAME = 'fa-auth-refresh';
const EXPIRY_MARGIN_MS = 30_000;

@Service()
export class AuthService {
  private api = inject(AuthApiService);
  private store = inject(AuthStore);
  private currentUserService = inject(CurrentUserService);
  private googleIdentity = inject(GoogleIdentityService);
  private router = inject(Router);
  private document = inject(DOCUMENT);
  private refreshInFlight: Observable<string> | null = null;

  loginWithGoogle(credential: string): Observable<CurrentUserDto> {
    return this.api.loginWithGoogle({ credential }).pipe(
      tap((dto) => this.store.setToken(dto, Date.now())),
      switchMap(() =>
        this.currentUserService.loadCurrentUser().pipe(
          catchError((error: unknown) => {
            this.store.clear();
            return throwError(() => error);
          }),
        ),
      ),
    );
  }

  refresh(): Observable<string> {
    if (!this.refreshInFlight) {
      this.refreshInFlight = this.withRefreshLock(() => this.api.refresh()).pipe(
        tap((dto) => this.store.setToken(dto, Date.now())),
        map((dto) => dto.accessToken),
        finalize(() => (this.refreshInFlight = null)),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    }
    return this.refreshInFlight;
  }

  restoreSession(): Observable<CurrentUserDto | null> {
    return this.refresh().pipe(
      switchMap(() => this.currentUserService.loadCurrentUser()),
      catchError(() => {
        this.store.clear();
        return of(null);
      }),
    );
  }

  logout(): Observable<void> {
    return this.api.logout().pipe(
      catchError(() => of(null)),
      tap(() => {
        this.googleIdentity.disableAutoSelect();
        this.store.clear();
        this.document.location.assign(LOGIN_PATH);
      }),
      map(() => undefined),
    );
  }

  expireSession(): void {
    this.store.clear();
    if (this.router.url.startsWith(LOGIN_PATH)) {
      return;
    }
    this.router.navigate([LOGIN_PATH]);
  }

  isExpiringSoon(now: number): boolean {
    const expiresAt = this.store.expiresAt();
    return expiresAt !== null && expiresAt - now <= EXPIRY_MARGIN_MS;
  }

  private withRefreshLock<T>(work: () => Observable<T>): Observable<T> {
    const locks = this.document.defaultView?.navigator?.locks;
    if (!locks) {
      return work();
    }
    return defer(() => locks.request(REFRESH_LOCK_NAME, () => firstValueFrom(work())));
  }
}
