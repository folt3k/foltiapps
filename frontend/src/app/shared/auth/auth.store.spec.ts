import { TestBed } from '@angular/core/testing';
import { AuthStore } from './auth.store';

describe('AuthStore', () => {
  let store: AuthStore;

  beforeEach(() => {
    store = TestBed.inject(AuthStore);
  });

  it('starts unauthenticated', () => {
    expect(store.accessToken()).toBeNull();
    expect(store.expiresAt()).toBeNull();
    expect(store.isAuthenticated()).toBe(false);
  });

  it('stores the token with an absolute expiry time', () => {
    store.setToken({ accessToken: 'jwt', expiresIn: 900 }, 1_000);

    expect(store.accessToken()).toBe('jwt');
    expect(store.expiresAt()).toBe(901_000);
    expect(store.isAuthenticated()).toBe(true);
  });

  it('clears the token', () => {
    store.setToken({ accessToken: 'jwt', expiresIn: 900 }, 1_000);
    store.clear();

    expect(store.accessToken()).toBeNull();
    expect(store.expiresAt()).toBeNull();
    expect(store.isAuthenticated()).toBe(false);
  });

  it('does not persist the token in web storage', () => {
    store.setToken({ accessToken: 'secret-jwt', expiresIn: 900 }, 1_000);

    expect(JSON.stringify({ ...localStorage })).not.toContain('secret-jwt');
    expect(JSON.stringify({ ...sessionStorage })).not.toContain('secret-jwt');
    expect(document.cookie).not.toContain('secret-jwt');
  });
});
