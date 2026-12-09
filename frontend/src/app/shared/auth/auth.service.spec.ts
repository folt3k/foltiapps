import { TestBed } from '@angular/core/testing';
import { DOCUMENT } from '@angular/core';
import { Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { AccessTokenDto, CurrentUserDto } from '@api';
import { CurrentUserService } from '../current-user/current-user.service';
import { AuthApiService } from './auth-api.service';
import { AuthService } from './auth.service';
import { AuthStore } from './auth.store';
import { GoogleIdentityService } from './google-identity.service';

const USER: CurrentUserDto = {
  id: 1,
  name: 'John',
  email: 'john@example.com',
  family: { id: 2 },
};

const TOKEN: AccessTokenDto = { accessToken: 'jwt', expiresIn: 900 };

interface FakeLocks {
  request: ReturnType<typeof vi.fn>;
  held: (() => void)[];
}

describe('AuthService', () => {
  let service: AuthService;
  let store: AuthStore;
  let api: {
    loginWithGoogle: ReturnType<typeof vi.fn>;
    refresh: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
  };
  let currentUser: { loadCurrentUser: ReturnType<typeof vi.fn> };
  let google: { disableAutoSelect: ReturnType<typeof vi.fn> };
  let router: { url: string; navigate: ReturnType<typeof vi.fn> };
  let doc: {
    location: { assign: ReturnType<typeof vi.fn> };
    defaultView: { navigator: { locks?: FakeLocks } } | null;
  };

  function setUp(locks?: FakeLocks): void {
    api = {
      loginWithGoogle: vi.fn(() => of(TOKEN)),
      refresh: vi.fn(() => of(TOKEN)),
      logout: vi.fn(() => of(undefined)),
    };
    currentUser = { loadCurrentUser: vi.fn(() => of(USER)) };
    google = { disableAutoSelect: vi.fn() };
    router = { url: '/zadania', navigate: vi.fn() };
    doc = { location: { assign: vi.fn() }, defaultView: { navigator: { locks } } };
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthApiService, useValue: api },
        { provide: CurrentUserService, useValue: currentUser },
        { provide: GoogleIdentityService, useValue: google },
        { provide: Router, useValue: router },
        { provide: DOCUMENT, useValue: doc },
      ],
    });
    service = TestBed.inject(AuthService);
    store = TestBed.inject(AuthStore);
  }

  function fakeLocks(): FakeLocks {
    const held: (() => void)[] = [];
    return {
      held,
      request: vi.fn((_name: string, callback: () => Promise<void>) => {
        const result = callback();
        held.push(() => undefined);
        return result.then(() => {
          held.pop();
        });
      }),
    };
  }

  describe('without Web Locks', () => {
    beforeEach(() => setUp());

    it('loginWithGoogle stores the token and loads the current user', () => {
      vi.spyOn(Date, 'now').mockReturnValue(1_000);
      let result: CurrentUserDto | undefined;
      service.loginWithGoogle('cred').subscribe((user) => (result = user));

      expect(api.loginWithGoogle).toHaveBeenCalledWith({ credential: 'cred' });
      expect(store.accessToken()).toBe('jwt');
      expect(store.expiresAt()).toBe(901_000);
      expect(result).toEqual(USER);
      vi.restoreAllMocks();
    });

    it('loginWithGoogle does not store anything on error', () => {
      api.loginWithGoogle.mockReturnValue(throwError(() => new Error('x')));
      let failed = false;
      service.loginWithGoogle('cred').subscribe({ error: () => (failed = true) });

      expect(failed).toBe(true);
      expect(store.isAuthenticated()).toBe(false);
      expect(currentUser.loadCurrentUser).not.toHaveBeenCalled();
    });

    it('loginWithGoogle clears the stored token and propagates the error when loading the user fails', () => {
      const failure = new Error('me failed');
      currentUser.loadCurrentUser.mockReturnValue(throwError(() => failure));
      let error: unknown;
      let emitted = false;
      service.loginWithGoogle('cred').subscribe({
        next: () => (emitted = true),
        error: (e) => (error = e),
      });

      expect(api.loginWithGoogle).toHaveBeenCalledWith({ credential: 'cred' });
      expect(currentUser.loadCurrentUser).toHaveBeenCalledTimes(1);
      expect(error).toBe(failure);
      expect(emitted).toBe(false);
      expect(store.isAuthenticated()).toBe(false);
      expect(store.accessToken()).toBeNull();
      expect(store.expiresAt()).toBeNull();
    });

    it('refresh stores the new token and emits it', () => {
      let token: string | undefined;
      service.refresh().subscribe((t) => (token = t));

      expect(token).toBe('jwt');
      expect(store.accessToken()).toBe('jwt');
    });

    it('refresh is single-flight for concurrent callers', () => {
      const response = new Subject<AccessTokenDto>();
      api.refresh.mockReturnValue(response);
      const tokens: string[] = [];

      service.refresh().subscribe((t) => tokens.push(t));
      service.refresh().subscribe((t) => tokens.push(t));
      service.refresh().subscribe((t) => tokens.push(t));

      expect(api.refresh).toHaveBeenCalledTimes(1);
      response.next({ accessToken: 'fresh', expiresIn: 900 });
      response.complete();
      expect(tokens).toEqual(['fresh', 'fresh', 'fresh']);
    });

    it('refresh returns the same observable while in flight', () => {
      api.refresh.mockReturnValue(new Subject<AccessTokenDto>());

      expect(service.refresh()).toBe(service.refresh());
    });

    it('refresh starts a new request after the previous one completed', () => {
      service.refresh().subscribe();
      service.refresh().subscribe();

      expect(api.refresh).toHaveBeenCalledTimes(2);
    });

    it('refresh starts a new request after the previous one failed', () => {
      api.refresh.mockReturnValueOnce(throwError(() => new Error('x')));
      let failed = false;
      service.refresh().subscribe({ error: () => (failed = true) });
      let token: string | undefined;
      service.refresh().subscribe((t) => (token = t));

      expect(failed).toBe(true);
      expect(token).toBe('jwt');
      expect(api.refresh).toHaveBeenCalledTimes(2);
    });

    it('refresh propagates the error to all concurrent callers', () => {
      const response = new Subject<AccessTokenDto>();
      api.refresh.mockReturnValue(response);
      let errors = 0;
      service.refresh().subscribe({ error: () => errors++ });
      service.refresh().subscribe({ error: () => errors++ });

      response.error(new Error('x'));

      expect(errors).toBe(2);
      expect(api.refresh).toHaveBeenCalledTimes(1);
    });

    it('restoreSession refreshes and loads the user', () => {
      let result: CurrentUserDto | null | undefined;
      service.restoreSession().subscribe((r) => (result = r));

      expect(result).toEqual(USER);
      expect(store.isAuthenticated()).toBe(true);
    });

    it('restoreSession completes with null and clears the store when refresh fails', () => {
      api.refresh.mockReturnValue(throwError(() => new Error('401')));
      let result: CurrentUserDto | null | undefined;
      let completed = false;
      service.restoreSession().subscribe({ next: (r) => (result = r), complete: () => (completed = true) });

      expect(result).toBeNull();
      expect(completed).toBe(true);
      expect(store.isAuthenticated()).toBe(false);
      expect(currentUser.loadCurrentUser).not.toHaveBeenCalled();
    });

    it('restoreSession clears the store when loading the user fails', () => {
      currentUser.loadCurrentUser.mockReturnValue(throwError(() => new Error('x')));
      let result: CurrentUserDto | null | undefined;
      service.restoreSession().subscribe((r) => (result = r));

      expect(result).toBeNull();
      expect(store.isAuthenticated()).toBe(false);
    });

    it('logout calls the api, clears the state and reloads to the login page', () => {
      store.setToken(TOKEN, 0);
      service.logout().subscribe();

      expect(api.logout).toHaveBeenCalledTimes(1);
      expect(google.disableAutoSelect).toHaveBeenCalled();
      expect(store.isAuthenticated()).toBe(false);
      expect(doc.location.assign).toHaveBeenCalledWith('/logowanie');
    });

    it('logout clears the state even when the api fails', () => {
      store.setToken(TOKEN, 0);
      api.logout.mockReturnValue(throwError(() => new Error('x')));
      let failed = false;
      service.logout().subscribe({ error: () => (failed = true) });

      expect(failed).toBe(false);
      expect(store.isAuthenticated()).toBe(false);
      expect(doc.location.assign).toHaveBeenCalledWith('/logowanie');
    });

    it('expireSession clears the store and navigates to login with return url', () => {
      store.setToken(TOKEN, 0);
      router.url = '/budzet-domowy?period=3';
      service.expireSession();

      expect(store.isAuthenticated()).toBe(false);
      expect(router.navigate).toHaveBeenCalledWith(['/logowanie'], {
        queryParams: { returnUrl: '/budzet-domowy?period=3' },
      });
    });

    it('expireSession omits the return url for root', () => {
      router.url = '/';
      service.expireSession();

      expect(router.navigate).toHaveBeenCalledWith(['/logowanie'], { queryParams: {} });
    });

    it('expireSession does not navigate when already on the login page', () => {
      router.url = '/logowanie?returnUrl=%2Fzadania';
      service.expireSession();

      expect(router.navigate).not.toHaveBeenCalled();
    });

    it('isExpiringSoon is false without a token', () => {
      expect(service.isExpiringSoon(0)).toBe(false);
    });

    it('isExpiringSoon uses a 30 second margin', () => {
      store.setToken({ accessToken: 'jwt', expiresIn: 60 }, 0);

      expect(service.isExpiringSoon(29_999)).toBe(false);
      expect(service.isExpiringSoon(30_000)).toBe(true);
      expect(service.isExpiringSoon(70_000)).toBe(true);
    });
  });

  describe('with Web Locks', () => {
    let locks: FakeLocks;

    beforeEach(() => {
      locks = fakeLocks();
      setUp(locks);
    });

    it('performs the refresh request inside a named lock', async () => {
      const response = new Subject<AccessTokenDto>();
      api.refresh.mockReturnValue(response);
      let token: string | undefined;
      service.refresh().subscribe((t) => (token = t));

      expect(locks.request).toHaveBeenCalledTimes(1);
      expect(locks.request.mock.calls[0][0]).toBe('fa-auth-refresh');
      expect(api.refresh).toHaveBeenCalledTimes(1);
      expect(locks.held.length).toBe(1);

      response.next({ accessToken: 'fresh', expiresIn: 900 });
      response.complete();
      await Promise.resolve();
      await Promise.resolve();

      expect(token).toBe('fresh');
      expect(locks.held.length).toBe(0);
    });

    it('takes the lock only once for concurrent callers', () => {
      api.refresh.mockReturnValue(new Subject<AccessTokenDto>());
      service.refresh().subscribe();
      service.refresh().subscribe();

      expect(locks.request).toHaveBeenCalledTimes(1);
      expect(api.refresh).toHaveBeenCalledTimes(1);
    });

    it('releases the lock when the refresh fails', async () => {
      api.refresh.mockReturnValue(throwError(() => new Error('x')));
      let failed = false;
      service.refresh().subscribe({ error: () => (failed = true) });
      await Promise.resolve();
      await Promise.resolve();

      expect(failed).toBe(true);
      expect(locks.held.length).toBe(0);
    });

    it('propagates a lock request failure', async () => {
      locks.request.mockImplementation(() => Promise.reject(new Error('lock failed')));
      let error: unknown;
      service.refresh().subscribe({ error: (e) => (error = e) });
      await Promise.resolve();
      await Promise.resolve();

      expect((error as Error).message).toBe('lock failed');
      expect(api.refresh).not.toHaveBeenCalled();
    });
  });
});
