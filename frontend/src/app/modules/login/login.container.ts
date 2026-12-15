import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { Router } from '@angular/router';
import { TuiIcon, TuiLoader, TuiNotification } from '@taiga-ui/core';
import { finalize } from 'rxjs';
import { ApiErrorDto } from '@api';
import { AuthService } from '../../shared/auth/auth.service';
import { GoogleSignInButtonComponent } from './google-sign-in-button/google-sign-in-button.component';

interface LoginError {
  readonly message: string;
  readonly appearance: 'negative' | 'warning';
}

@Component({
  selector: 'fa-login',
  imports: [TuiIcon, TuiLoader, TuiNotification, GoogleSignInButtonComponent],
  templateUrl: './login.container.html',
})
export class LoginContainer {
  private auth = inject(AuthService);
  private router = inject(Router);

  protected readonly loading = signal(false);
  protected readonly error = signal<LoginError | null>(null);

  protected login(credential: string): void {
    this.loading.set(true);
    this.error.set(null);
    this.auth
      .loginWithGoogle(credential)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: () => this.router.navigateByUrl('/'),
        error: (error: unknown) => this.error.set(this.toLoginError(error)),
      });
  }

  protected buttonFailed(): void {
    this.error.set({
      message: 'Nie udało się załadować logowania Google. Odśwież stronę i spróbuj ponownie.',
      appearance: 'negative',
    });
  }

  private toLoginError(error: unknown): LoginError {
    if (!(error instanceof HttpErrorResponse)) {
      return { message: 'Nie udało się zalogować. Spróbuj ponownie.', appearance: 'negative' };
    }
    const body = this.isApiError(error.error) ? error.error : null;
    if (error.status === HttpStatusCode.Forbidden && body) {
      return { message: body.message, appearance: 'warning' };
    }
    if (error.status === HttpStatusCode.Unauthorized) {
      return {
        message: 'Nie udało się zweryfikować konta Google. Spróbuj ponownie.',
        appearance: 'negative',
      };
    }
    if (error.status === HttpStatusCode.Conflict && body) {
      return { message: body.message, appearance: 'negative' };
    }
    if (error.status === 0) {
      return {
        message: 'Brak połączenia z serwerem. Sprawdź połączenie z internetem.',
        appearance: 'negative',
      };
    }
    return { message: 'Nie udało się zalogować. Spróbuj ponownie później.', appearance: 'negative' };
  }

  private isApiError(value: unknown): value is ApiErrorDto {
    return (
      typeof value === 'object' &&
      value !== null &&
      typeof (value as Partial<ApiErrorDto>).message === 'string' &&
      typeof (value as Partial<ApiErrorDto>).status === 'number'
    );
  }
}
