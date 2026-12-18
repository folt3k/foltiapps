import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Component } from '@angular/core';
import { provideTaiga, TuiRoot } from '@taiga-ui/core';
import { BehaviorSubject, map, Observable, of, Subject } from 'rxjs';
import { CurrentUserDto } from '@api';
import { CurrentUserService } from '../../shared/current-user/current-user.service';
import { CurrentUserStore } from '../../shared/current-user/current-user.store';
import { AuthService } from '../../shared/auth/auth.service';
import { SidebarMode, TABLET_QUERY, WIDE_QUERY } from '../layout.breakpoints';
import { LayoutStore } from '../layout.store';
import { HeaderComponent } from './header.component';

const USER: CurrentUserDto = {
  id: 1,
  name: 'John Smith',
  email: 'john@example.com',
  family: { id: 2 },
};

const queriesFor = (mode: SidebarMode): Record<string, boolean> => ({
  [TABLET_QUERY]: mode !== 'mobile',
  [WIDE_QUERY]: mode === 'full',
});

const createMemoryStorage = (): Storage => {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (key: string) => data.get(key) ?? null,
    key: (index: number) => Array.from(data.keys())[index] ?? null,
    removeItem: (key: string) => {
      data.delete(key);
    },
    setItem: (key: string, value: string) => {
      data.set(key, String(value));
    },
  };
};

class FakeBreakpointObserver {
  readonly state = new BehaviorSubject<Record<string, boolean>>(queriesFor('mobile'));

  setMode = (mode: SidebarMode): void => this.state.next(queriesFor(mode));

  observe = (value: string | string[]): Observable<BreakpointState> =>
    this.state.pipe(
      map((matches) => {
        const queries = Array.isArray(value) ? value : [value];
        const breakpoints = Object.fromEntries(queries.map((query) => [query, matches[query] ?? false]));
        return { matches: Object.values(breakpoints).some(Boolean), breakpoints };
      }),
    );

  isMatched = (query: string): boolean => this.state.value[query] ?? false;
}

@Component({
  imports: [TuiRoot, HeaderComponent],
  template: '<tui-root><fa-header /></tui-root>',
})
class HostComponent {}

describe('HeaderComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let el: HTMLElement;
  let store: CurrentUserStore;
  let layout: LayoutStore;
  let breakpoints: FakeBreakpointObserver;
  let response: Subject<CurrentUserDto>;
  let service: { loadCurrentUser: ReturnType<typeof vi.fn> };
  let auth: { logout: ReturnType<typeof vi.fn> };

  const hamburger = (): HTMLButtonElement => {
    const button = el.querySelector<HTMLButtonElement>('header > div > button[aria-controls]');
    if (!button) {
      throw new Error('Hamburger button not found');
    }
    return button;
  };

  const userButton = (): HTMLButtonElement | undefined =>
    Array.from(el.querySelectorAll<HTMLButtonElement>('header button')).find((b) =>
      b.textContent?.includes('Menu użytkownika'),
    );

  const logoutOption = (): HTMLButtonElement | undefined =>
    Array.from(document.querySelectorAll<HTMLButtonElement>('button[role="menuitem"]')).find((b) =>
      b.textContent?.includes('Wyloguj się'),
    );

  beforeEach(async () => {
    vi.stubGlobal('localStorage', createMemoryStorage());
    breakpoints = new FakeBreakpointObserver();
    response = new Subject<CurrentUserDto>();
    service = { loadCurrentUser: vi.fn(() => response) };
    auth = { logout: vi.fn(() => of(undefined)) };
    await TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [
        provideTaiga(),
        provideRouter([]),
        { provide: BreakpointObserver, useValue: breakpoints },
        { provide: CurrentUserService, useValue: service },
        { provide: AuthService, useValue: auth },
      ],
    }).compileComponents();

    store = TestBed.inject(CurrentUserStore);
    layout = TestBed.inject(LayoutStore);
    fixture = TestBed.createComponent(HostComponent);
    el = fixture.nativeElement;
    document.body.appendChild(el);
    await fixture.whenStable();
  });

  afterEach(() => {
    el.remove();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('does not show user data without a user', () => {
    expect(el.textContent).not.toContain(USER.name);
    expect(userButton()).toBeUndefined();
    expect(el.querySelectorAll('header button').length).toBe(1);
  });

  it('shows the user name after loading', async () => {
    store.setUser(USER);
    await fixture.whenStable();

    expect(el.textContent).toContain('John Smith');
  });

  it('user loading error does not break the header', async () => {
    expect(() => response.error(new Error('x'))).not.toThrow();
    await fixture.whenStable();

    expect(store.user()).toBeNull();
    expect(el.querySelector('header')).not.toBeNull();
    expect(hamburger()).not.toBeNull();
  });

  it('opens the user menu and logs out on click', async () => {
    store.setUser(USER);
    await fixture.whenStable();
    userButton()!.click();
    await fixture.whenStable();

    expect(userButton()!.getAttribute('aria-expanded')).toBe('true');
    const option = logoutOption();
    expect(option).toBeDefined();
    option!.click();
    await fixture.whenStable();

    expect(auth.logout).toHaveBeenCalledTimes(1);
    expect(userButton()!.getAttribute('aria-expanded')).toBe('false');
  });

  it('shows user initials', async () => {
    store.setUser(USER);
    await fixture.whenStable();

    expect(el.textContent).toContain('JS');
    expect(el.textContent).toContain('john@example.com');
  });

  it('renders the brand right after the hamburger', () => {
    const brand = el.querySelector('fa-brand');
    expect(brand).not.toBeNull();
    expect(hamburger().parentElement?.nextElementSibling).toBe(brand);
    expect(brand!.querySelector('a')?.getAttribute('href')).toBe('/');
  });

  describe('hamburger in mobile mode', () => {
    it('is visible and labelled as open menu', () => {
      expect(hamburger().className).not.toContain('hidden');
      expect(hamburger().textContent?.trim()).toBe('Otwórz menu');
      expect(hamburger().getAttribute('aria-controls')).toBe('main-drawer');
      expect(hamburger().getAttribute('aria-expanded')).toBe('false');
    });

    it('opens the drawer on click', async () => {
      hamburger().click();
      await fixture.whenStable();

      expect(layout.sidebarOpen()).toBe(true);
      expect(hamburger().getAttribute('aria-expanded')).toBe('true');
      expect(hamburger().textContent?.trim()).toBe('Otwórz menu');
    });
  });

  describe('hamburger in mini mode', () => {
    beforeEach(async () => {
      breakpoints.setMode('mini');
      await fixture.whenStable();
    });

    it('controls the drawer and keeps the open label', async () => {
      expect(hamburger().textContent?.trim()).toBe('Otwórz menu');
      expect(hamburger().getAttribute('aria-controls')).toBe('main-drawer');

      hamburger().click();
      await fixture.whenStable();

      expect(layout.overlayOpen()).toBe(true);
      expect(hamburger().getAttribute('aria-expanded')).toBe('true');
    });
  });

  describe('hamburger in full mode', () => {
    beforeEach(async () => {
      breakpoints.setMode('full');
      await fixture.whenStable();
    });

    it('controls the sidebar and is labelled as collapse', () => {
      expect(hamburger().getAttribute('aria-controls')).toBe('main-sidebar');
      expect(hamburger().getAttribute('aria-expanded')).toBe('true');
      expect(hamburger().textContent?.trim()).toBe('Zwiń menu');
    });

    it('collapses and expands the sidebar', async () => {
      hamburger().click();
      await fixture.whenStable();

      expect(layout.desktopCollapsed()).toBe(true);
      expect(layout.sidebarOpen()).toBe(false);
      expect(hamburger().getAttribute('aria-expanded')).toBe('false');
      expect(hamburger().textContent?.trim()).toBe('Rozwiń menu');

      hamburger().click();
      await fixture.whenStable();

      expect(layout.desktopCollapsed()).toBe(false);
      expect(hamburger().textContent?.trim()).toBe('Zwiń menu');
    });
  });
});
