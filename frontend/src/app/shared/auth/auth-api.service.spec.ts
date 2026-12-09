import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthApiService } from './auth-api.service';

describe('AuthApiService', () => {
  let service: AuthApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('posts the Google credential with credentials', () => {
    let result: unknown;
    service.loginWithGoogle({ credential: 'cred' }).subscribe((r) => (result = r));

    const req = http.expectOne('/auth/google');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ credential: 'cred' });
    expect(req.request.withCredentials).toBe(true);
    req.flush({ accessToken: 'jwt', expiresIn: 900 });
    expect(result).toEqual({ accessToken: 'jwt', expiresIn: 900 });
  });

  it('posts refresh with credentials and no body', () => {
    service.refresh().subscribe();

    const req = http.expectOne('/auth/refresh');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toBeNull();
    expect(req.request.withCredentials).toBe(true);
    req.flush({ accessToken: 'jwt', expiresIn: 900 });
  });

  it('posts logout with credentials', () => {
    service.logout().subscribe();

    const req = http.expectOne('/auth/logout');
    expect(req.request.method).toBe('POST');
    expect(req.request.withCredentials).toBe(true);
    req.flush(null, { status: 204, statusText: 'No Content' });
  });
});
