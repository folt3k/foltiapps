import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { By } from '@angular/platform-browser';
import { provideTaiga } from '@taiga-ui/core';
import { of, Subject, throwError } from 'rxjs';
import { CurrentUserDto } from '@api';
import { AuthService } from '../../shared/auth/auth.service';
import { GoogleIdentityService } from '../../shared/auth/google-identity.service';
import { LoginContainer } from './login.container';

const USER: CurrentUserDto = { id: 1, name: 'John', email: 'john@example.com', family: { id: 2 } };

describe('LoginContainer', () => {
  let fixture: ComponentFixture<LoginContainer>;
  let el: HTMLElement;
  let auth: { loginWithGoogle: ReturnType<typeof vi.fn> };
  let router: Router;

  async function setUp(returnUrl: string | null = null): Promise<void> {
    auth = { loginWithGoogle: vi.fn(() => of(USER)) };
    await TestBed.configureTestingModule({
      imports: [LoginContainer],
      providers: [
        provideTaiga(),
        provideRouter([]),
        { provide: AuthService, useValue: auth },
        {
          provide: GoogleIdentityService,
          useValue: { renderButton: vi.fn(() => Promise.resolve()), releaseButton: vi.fn() },
        },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap(returnUrl ? { returnUrl } : {}) } },
        },
      ],
    }).compileComponents();
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(LoginContainer);
    el = fixture.nativeElement;
    await fixture.whenStable();
  }

  async function emitCredential(credential = 'cred'): Promise<void> {
    fixture.debugElement
      .query(By.css('fa-google-sign-in-button'))
      .triggerEventHandler('credential', credential);
    await fixture.whenStable();
  }

  function alertText(): string {
    return el.querySelector('[role="alert"]')?.textContent?.trim() ?? '';
  }

  it('logs in and navigates to root by default', async () => {
    await setUp();
    await emitCredential('google-jwt');

    expect(auth.loginWithGoogle).toHaveBeenCalledWith('google-jwt');
    expect(router.navigateByUrl).toHaveBeenCalledWith('/');
  });

  it('navigates to a safe return url', async () => {
    await setUp('/budzet-domowy?period=3');
    await emitCredential();

    expect(router.navigateByUrl).toHaveBeenCalledWith('/budzet-domowy?period=3');
  });

  it.each(['https://evil.example.com', '//evil.example.com', '/logowanie'])(
    'ignores unsafe return url %s',
    async (returnUrl) => {
      await setUp(returnUrl);
      await emitCredential();

      expect(router.navigateByUrl).toHaveBeenCalledWith('/');
    },
  );

  it('shows the loader while logging in', async () => {
    await setUp();
    const response = new Subject<CurrentUserDto>();
    auth.loginWithGoogle.mockReturnValue(response);
    await emitCredential();

    expect(el.querySelector('tui-loader')?.getAttribute('aria-busy')).toBe('true');
    response.next(USER);
    response.complete();
    await fixture.whenStable();
    expect(el.querySelector('tui-loader')?.getAttribute('aria-busy')).toBe('false');
  });

  it('shows the registration disabled message from the api', async () => {
    await setUp();
    auth.loginWithGoogle.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 403,
            error: { status: 403, message: 'Rejestracja wyłączona.' },
          }),
      ),
    );
    await emitCredential();

    expect(alertText()).toBe('Rejestracja wyłączona.');
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });

  it('shows a verification message for 401', async () => {
    await setUp();
    auth.loginWithGoogle.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 401 })));
    await emitCredential();

    expect(alertText()).toContain('Nie udało się zweryfikować konta Google');
  });

  it('shows the conflict message from the api for 409', async () => {
    await setUp();
    auth.loginWithGoogle.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: { status: 409, message: 'E-mail powiązany z innym kontem.', code: null },
          }),
      ),
    );
    await emitCredential();

    expect(alertText()).toBe('E-mail powiązany z innym kontem.');
  });

  it('shows a connection message for status 0', async () => {
    await setUp();
    auth.loginWithGoogle.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 0 })));
    await emitCredential();

    expect(alertText()).toContain('Brak połączenia z serwerem');
  });

  it('shows a generic message for other errors', async () => {
    await setUp();
    auth.loginWithGoogle.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    await emitCredential();

    expect(alertText()).toContain('Spróbuj ponownie później');
  });

  it('shows a generic message for non-http errors', async () => {
    await setUp();
    auth.loginWithGoogle.mockReturnValue(throwError(() => new Error('x')));
    await emitCredential();

    expect(alertText()).toContain('Nie udało się zalogować');
  });

  it('clears the previous error on a new attempt', async () => {
    await setUp();
    auth.loginWithGoogle.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 500 })));
    await emitCredential();
    expect(alertText()).not.toBe('');

    await emitCredential();
    expect(el.querySelector('[role="alert"]')).toBeNull();
  });

  it('shows an error when the Google button fails to load', async () => {
    await setUp();
    fixture.debugElement.query(By.css('fa-google-sign-in-button')).triggerEventHandler('failed');
    await fixture.whenStable();

    expect(alertText()).toContain('Nie udało się załadować logowania Google');
  });
});
