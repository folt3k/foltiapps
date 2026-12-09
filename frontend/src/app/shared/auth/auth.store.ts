import { computed, Service, signal } from '@angular/core';
import { AccessTokenDto } from '@api';

@Service()
export class AuthStore {
  private _accessToken = signal<string | null>(null);
  private _expiresAt = signal<number | null>(null);

  accessToken = this._accessToken.asReadonly();
  expiresAt = this._expiresAt.asReadonly();
  isAuthenticated = computed(() => this._accessToken() !== null);

  setToken(dto: AccessTokenDto, now: number): void {
    this._accessToken.set(dto.accessToken);
    this._expiresAt.set(now + dto.expiresIn * 1000);
  }

  clear(): void {
    this._accessToken.set(null);
    this._expiresAt.set(null);
  }
}
