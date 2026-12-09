import { TestBed } from '@angular/core/testing';
import {
  HttpClient,
  HttpErrorResponse,
  HttpRequest,
  HttpResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom, of, Subject, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { AuthStore } from '../auth/auth.store';
import { apiRequestInterceptor } from './api-request.interceptor';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let controller: HttpTestingController;
  let store: AuthStore;
  let auth: {
    isExpiringSoon: ReturnType<typeof vi.fn>;
    refresh: ReturnType<typeof vi.fn>;
    expireSession: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    auth = {
      isExpiringSoon: vi.fn(() => false),
      refresh: vi.fn(() => of('fresh')),
      expireSession: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiRequestInterceptor, authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: auth },
      ],
    });
    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
    store = TestBed.inject(AuthStore);
    store.setToken({ accessToken: 'current', expiresIn: 900 }, Date.now());
  });

  afterEach(() => controller.verify());

  function refreshError(status: number): HttpErrorResponse {
    return new HttpErrorResponse({ status, statusText: 'Error', url: '/api/auth/refresh' });
  }

  function unauthorized(): [null, { status: number; statusText: string }] {
    return [null, { status: 401, statusText: 'Unauthorized' }];
  }

  it('attaches the bearer token to api requests', () => {
    http.get('/items').subscribe();

    const req = controller.expectOne('/api/items');
    expect(req.request.headers.get('Authorization')).toBe('Bearer current');
    req.flush([]);
  });

  it('does not attach a header without a token', () => {
    store.clear();
    http.get('/items').subscribe();

    const req = controller.expectOne('/api/items');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush([]);
  });

  it.each(['/auth/refresh', '/auth/google', '/auth/logout'])(
    'does not attach the bearer token nor refresh for %s',
    (url) => {
      let error: unknown;
      http.post(url, null).subscribe({ error: (e) => (error = e) });

      const req = controller.expectOne(`/api${url}`);
      expect(req.request.headers.has('Authorization')).toBe(false);
      req.flush(...unauthorized());

      expect((error as HttpErrorResponse).status).toBe(401);
      expect(auth.refresh).not.toHaveBeenCalled();
      expect(auth.isExpiringSoon).not.toHaveBeenCalled();
      expect(auth.expireSession).not.toHaveBeenCalled();
    },
  );

  it('passes non-api requests through untouched', async () => {
    const next = vi.fn((req: HttpRequest<unknown>) =>
      of(new HttpResponse({ body: req.headers.has('Authorization') })),
    );
    const request = new HttpRequest('GET', 'https://accounts.google.com/gsi/client');

    const result = await TestBed.runInInjectionContext(() => firstValueFrom(authInterceptor(request, next)));

    expect((result as HttpResponse<boolean>).body).toBe(false);
    expect(auth.isExpiringSoon).not.toHaveBeenCalled();
  });

  it('refreshes the token before sending when it expires soon', () => {
    auth.isExpiringSoon.mockReturnValue(true);
    http.get('/items').subscribe();

    expect(auth.refresh).toHaveBeenCalledTimes(1);
    const req = controller.expectOne('/api/items');
    expect(req.request.headers.get('Authorization')).toBe('Bearer fresh');
    req.flush([]);
  });

  it('waits for the pending refresh before sending', () => {
    const refresh = new Subject<string>();
    auth.isExpiringSoon.mockReturnValue(true);
    auth.refresh.mockReturnValue(refresh);
    http.get('/items').subscribe();

    controller.expectNone('/api/items');
    refresh.next('fresh');
    refresh.complete();
    controller.expectOne('/api/items').flush([]);
  });

  it('expires the session and does not send when the proactive refresh is rejected', () => {
    auth.isExpiringSoon.mockReturnValue(true);
    const rejected = refreshError(401);
    auth.refresh.mockReturnValue(throwError(() => rejected));
    let error: unknown;
    http.get('/items').subscribe({ error: (e) => (error = e) });

    controller.expectNone('/api/items');
    expect(auth.expireSession).toHaveBeenCalledTimes(1);
    expect(error).toBe(rejected);
  });

  it.each([0, 429, 503])(
    'keeps the session and does not send when the proactive refresh fails with status %s',
    (status) => {
      auth.isExpiringSoon.mockReturnValue(true);
      const failure = refreshError(status);
      auth.refresh.mockReturnValue(throwError(() => failure));
      let error: unknown;
      http.get('/items').subscribe({ error: (e) => (error = e) });

      controller.expectNone('/api/items');
      expect(auth.expireSession).not.toHaveBeenCalled();
      expect(error).toBe(failure);
    },
  );

  it('refreshes and retries once after 401', () => {
    let result: unknown;
    http.get('/items').subscribe((r) => (result = r));

    const first = controller.expectOne('/api/items');
    expect(first.request.headers.get('Authorization')).toBe('Bearer current');
    first.flush(...unauthorized());

    expect(auth.refresh).toHaveBeenCalledTimes(1);
    const retry = controller.expectOne('/api/items');
    expect(retry.request.headers.get('Authorization')).toBe('Bearer fresh');
    retry.flush(['ok']);

    expect(result).toEqual(['ok']);
    expect(auth.expireSession).not.toHaveBeenCalled();
  });

  it('does not retry a second time when the retry also returns 401', () => {
    let error: unknown;
    http.get('/items').subscribe({ error: (e) => (error = e) });

    controller.expectOne('/api/items').flush(...unauthorized());
    controller.expectOne('/api/items').flush(...unauthorized());

    controller.expectNone('/api/items');
    expect(auth.refresh).toHaveBeenCalledTimes(1);
    expect((error as HttpErrorResponse).status).toBe(401);
  });

  it('expires the session and propagates the original error when refresh after 401 is rejected', () => {
    auth.refresh.mockReturnValue(throwError(() => refreshError(401)));
    let error: unknown;
    http.get('/items').subscribe({ error: (e) => (error = e) });

    controller.expectOne('/api/items').flush(...unauthorized());

    controller.expectNone('/api/items');
    expect(auth.expireSession).toHaveBeenCalledTimes(1);
    expect(error).toBeInstanceOf(HttpErrorResponse);
    expect((error as HttpErrorResponse).status).toBe(401);
  });

  it.each([0, 429, 503])(
    'keeps the session and propagates the refresh error when refresh after 401 fails with status %s',
    (status) => {
      const failure = refreshError(status);
      auth.refresh.mockReturnValue(throwError(() => failure));
      let error: unknown;
      http.get('/items').subscribe({ error: (e) => (error = e) });

      controller.expectOne('/api/items').flush(...unauthorized());

      controller.expectNone('/api/items');
      expect(auth.expireSession).not.toHaveBeenCalled();
      expect(error).toBe(failure);
    },
  );

  it('expires the session and propagates the original error when refresh after 401 is forbidden', () => {
    auth.refresh.mockReturnValue(throwError(() => refreshError(403)));
    let error: unknown;
    http.get('/items').subscribe({ error: (e) => (error = e) });

    controller.expectOne('/api/items').flush(...unauthorized());

    controller.expectNone('/api/items');
    expect(auth.expireSession).toHaveBeenCalledTimes(1);
    expect((error as HttpErrorResponse).status).toBe(401);
    expect((error as HttpErrorResponse).url).toBe('/api/items');
  });

  it('expires the session when the proactive refresh is forbidden', () => {
    auth.isExpiringSoon.mockReturnValue(true);
    const rejected = refreshError(403);
    auth.refresh.mockReturnValue(throwError(() => rejected));
    let error: unknown;
    http.get('/items').subscribe({ error: (e) => (error = e) });

    controller.expectNone('/api/items');
    expect(auth.expireSession).toHaveBeenCalledTimes(1);
    expect(error).toBe(rejected);
  });

  it('keeps the session when the proactive refresh fails with a non-http error', () => {
    auth.isExpiringSoon.mockReturnValue(true);
    const failure = new Error('lock failed');
    auth.refresh.mockReturnValue(throwError(() => failure));
    let error: unknown;
    http.get('/items').subscribe({ error: (e) => (error = e) });

    controller.expectNone('/api/items');
    expect(auth.expireSession).not.toHaveBeenCalled();
    expect(error).toBe(failure);
  });

  it('keeps the session and propagates a non-http refresh error after 401', () => {
    const failure = new Error('lock failed');
    auth.refresh.mockReturnValue(throwError(() => failure));
    let error: unknown;
    http.get('/items').subscribe({ error: (e) => (error = e) });

    controller.expectOne('/api/items').flush(...unauthorized());

    controller.expectNone('/api/items');
    expect(auth.expireSession).not.toHaveBeenCalled();
    expect(error).toBe(failure);
  });

  it.each([403, 404, 500])('does not refresh on status %s', (status) => {
    let error: unknown;
    http.get('/items').subscribe({ error: (e) => (error = e) });

    controller.expectOne('/api/items').flush(null, { status, statusText: 'Error' });

    expect(auth.refresh).not.toHaveBeenCalled();
    expect((error as HttpErrorResponse).status).toBe(status);
  });

  it('retries each concurrent request once using the shared refresh', () => {
    http.get('/a').subscribe();
    http.get('/b').subscribe();

    controller.expectOne('/api/a').flush(...unauthorized());
    controller.expectOne('/api/b').flush(...unauthorized());

    const retryA = controller.expectOne('/api/a');
    const retryB = controller.expectOne('/api/b');
    expect(retryA.request.headers.get('Authorization')).toBe('Bearer fresh');
    expect(retryB.request.headers.get('Authorization')).toBe('Bearer fresh');
    retryA.flush({});
    retryB.flush({});
  });
});
