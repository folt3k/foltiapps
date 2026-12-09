import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { authGuard } from './auth.guard';
import { AuthStore } from './auth.store';
import { guestGuard } from './guest.guard';

@Component({ template: 'page' })
class PageComponent {}

describe('auth guards', () => {
  let store: AuthStore;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'logowanie', canMatch: [guestGuard], component: PageComponent },
          {
            path: '',
            canMatch: [authGuard],
            children: [
              { path: '', redirectTo: 'zadania', pathMatch: 'full' },
              { path: 'zadania', component: PageComponent },
              { path: 'budzet-domowy', component: PageComponent },
            ],
          },
        ]),
      ],
    });
    store = TestBed.inject(AuthStore);
    router = TestBed.inject(Router);
  });

  describe('authGuard', () => {
    it('allows an authenticated user', async () => {
      store.setToken({ accessToken: 'jwt', expiresIn: 900 }, Date.now());
      const harness = await RouterTestingHarness.create();
      await harness.navigateByUrl('/budzet-domowy');

      expect(router.url).toBe('/budzet-domowy');
    });

    it('redirects a guest to login with the return url', async () => {
      const harness = await RouterTestingHarness.create();
      await harness.navigateByUrl('/budzet-domowy?period=3');

      const tree = router.parseUrl(router.url);
      expect(tree.root.children['primary'].segments.map((s) => s.path)).toEqual(['logowanie']);
      expect(tree.queryParams).toEqual({ returnUrl: '/budzet-domowy?period=3' });
    });

    it('redirects a guest to login without return url for root', async () => {
      const harness = await RouterTestingHarness.create();
      await harness.navigateByUrl('/');

      expect(router.url).toBe('/logowanie');
    });
  });

  describe('guestGuard', () => {
    it('allows a guest to open the login page', async () => {
      const harness = await RouterTestingHarness.create();
      await harness.navigateByUrl('/logowanie');

      expect(router.url).toBe('/logowanie');
    });

    it('redirects an authenticated user away from the login page', async () => {
      store.setToken({ accessToken: 'jwt', expiresIn: 900 }, Date.now());
      const harness = await RouterTestingHarness.create();
      await harness.navigateByUrl('/logowanie');

      expect(router.url).toBe('/zadania');
    });
  });
});
