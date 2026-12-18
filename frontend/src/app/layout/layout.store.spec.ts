import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Component } from '@angular/core';
import { BehaviorSubject, map, Observable } from 'rxjs';
import { LayoutStore } from './layout.store';
import { SidebarMode, TABLET_QUERY, WIDE_QUERY } from './layout.breakpoints';
import { routes } from '../app.routes';
import { NotesContainer } from '../modules/notes/notes.container';

@Component({ template: '' })
class EmptyComponent {}

const COLLAPSED_KEY = 'layout.sidebarCollapsed';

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

describe('LayoutStore', () => {
  let store: LayoutStore;
  let router: Router;
  let breakpoints: FakeBreakpointObserver;

  const create = (mode: SidebarMode): void => {
    breakpoints.setMode(mode);
    store = TestBed.inject(LayoutStore);
    router = TestBed.inject(Router);
    TestBed.tick();
  };

  beforeEach(() => {
    vi.stubGlobal('localStorage', createMemoryStorage());
    breakpoints = new FakeBreakpointObserver();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'notatki', component: EmptyComponent }]),
        { provide: BreakpointObserver, useValue: breakpoints },
      ],
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('contains the notes item', () => {
    create('mobile');
    expect(store.items.find((e) => e.id === 'notes')).toEqual({
      id: 'notes',
      label: 'Notatki',
      path: 'notatki',
      icon: '@tui.notebook-pen',
    });
  });

  it('navigates to notes and marks the item as active', async () => {
    create('mobile');
    store.sidebarOpen.set(true);
    store.select('notes');
    await new Promise((resolve) => setTimeout(resolve));
    expect(router.url).toBe('/notatki');
    expect(store.active()).toBe('notes');
    expect(store.sidebarOpen()).toBe(false);
  });

  it('lazily loads the notes container for the notes route', async () => {
    const shell = routes.find((e) => e.path === '' && e.children);
    const route = shell?.children?.find((e) => e.path === 'notatki');
    expect(route?.loadComponent).toBeDefined();
    expect(await route!.loadComponent!()).toBe(NotesContainer);
  });

  describe('mode', () => {
    it.each<[SidebarMode]>([['mobile'], ['mini'], ['full']])('resolves %s from breakpoints', (mode) => {
      create(mode);
      expect(store.mode()).toBe(mode);
    });

    it('follows breakpoint changes', () => {
      create('mobile');
      breakpoints.setMode('mini');
      expect(store.mode()).toBe('mini');
      breakpoints.setMode('full');
      expect(store.mode()).toBe('full');
      breakpoints.setMode('mobile');
      expect(store.mode()).toBe('mobile');
    });

    it('uses the real matchMedia stub as mobile by default', () => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ providers: [provideRouter([])] });
      const realStore = TestBed.inject(LayoutStore);
      expect(realStore.mode()).toBe('mobile');
    });
  });

  describe('full mode', () => {
    beforeEach(() => create('full'));

    it('starts expanded without a persisted value', () => {
      expect(store.desktopCollapsed()).toBe(false);
      expect(store.railCollapsed()).toBe(false);
      expect(store.menuExpanded()).toBe(true);
      expect(store.menuControls()).toBe('main-sidebar');
    });

    it('toggleSidebar toggles only desktopCollapsed', () => {
      store.toggleSidebar();
      expect(store.desktopCollapsed()).toBe(true);
      expect(store.sidebarOpen()).toBe(false);
      expect(store.overlayOpen()).toBe(false);
      expect(store.railCollapsed()).toBe(true);
      expect(store.menuExpanded()).toBe(false);

      store.toggleSidebar();
      expect(store.desktopCollapsed()).toBe(false);
      expect(store.railCollapsed()).toBe(false);
      expect(store.menuExpanded()).toBe(true);
    });

    it('persists desktopCollapsed in localStorage', () => {
      store.toggleSidebar();
      TestBed.tick();
      expect(localStorage.getItem(COLLAPSED_KEY)).toBe('true');

      store.toggleSidebar();
      TestBed.tick();
      expect(localStorage.getItem(COLLAPSED_KEY)).toBe('false');
    });

    it('overlayOpen is always false', () => {
      store.sidebarOpen.set(true);
      expect(store.overlayOpen()).toBe(false);
    });

    it('select does not change desktopCollapsed', async () => {
      store.toggleSidebar();
      store.select('notes');
      await new Promise((resolve) => setTimeout(resolve));
      expect(store.desktopCollapsed()).toBe(true);
      expect(router.url).toBe('/notatki');
    });

    it('select with unknown id does not navigate', async () => {
      const navigate = vi.spyOn(router, 'navigate');
      store.select('unknown');
      await new Promise((resolve) => setTimeout(resolve));
      expect(navigate).not.toHaveBeenCalled();
      expect(store.sidebarOpen()).toBe(false);
    });
  });

  describe('persisted collapse', () => {
    it('works without localStorage', () => {
      vi.stubGlobal('localStorage', undefined);
      expect(() => create('full')).not.toThrow();
      expect(store.desktopCollapsed()).toBe(false);
      store.toggleSidebar();
      expect(() => TestBed.tick()).not.toThrow();
      expect(store.desktopCollapsed()).toBe(true);
    });

    it('restores collapsed state from localStorage', () => {
      localStorage.setItem(COLLAPSED_KEY, 'true');
      create('full');
      expect(store.desktopCollapsed()).toBe(true);
      expect(store.railCollapsed()).toBe(true);
      expect(store.menuExpanded()).toBe(false);
    });

    it.each<[SidebarMode]>([['mobile'], ['mini'], ['full']])(
      'does not write to localStorage on startup in %s mode',
      (mode) => {
        const setItem = vi.spyOn(localStorage, 'setItem');
        create(mode);
        TestBed.tick();
        expect(setItem).not.toHaveBeenCalled();
        expect(localStorage.getItem(COLLAPSED_KEY)).toBeNull();
      },
    );

    it('does not overwrite a persisted value on startup', () => {
      localStorage.setItem(COLLAPSED_KEY, 'true');
      const setItem = vi.spyOn(localStorage, 'setItem');
      create('mobile');
      breakpoints.setMode('full');
      TestBed.tick();
      expect(setItem).not.toHaveBeenCalled();
      expect(localStorage.getItem(COLLAPSED_KEY)).toBe('true');
    });

    it.each<[SidebarMode]>([['mobile'], ['mini']])('does not persist when toggling in %s mode', (mode) => {
      const setItem = vi.spyOn(localStorage, 'setItem');
      create(mode);
      store.toggleSidebar();
      TestBed.tick();
      expect(setItem).not.toHaveBeenCalled();
      expect(localStorage.getItem(COLLAPSED_KEY)).toBeNull();
    });

    it('does not persist direct desktopCollapsed changes', () => {
      create('full');
      store.desktopCollapsed.set(true);
      TestBed.tick();
      expect(localStorage.getItem(COLLAPSED_KEY)).toBeNull();
    });

    it('ignores non-true values', () => {
      localStorage.setItem(COLLAPSED_KEY, 'yes');
      create('full');
      expect(store.desktopCollapsed()).toBe(false);
    });

    it('falls back to expanded when localStorage throws', () => {
      const storage = createMemoryStorage();
      storage.getItem = vi.fn(() => {
        throw new Error('denied');
      });
      storage.setItem = vi.fn(() => {
        throw new Error('denied');
      });
      vi.stubGlobal('localStorage', storage);
      expect(() => create('full')).not.toThrow();
      expect(store.desktopCollapsed()).toBe(false);
      expect(() => {
        store.toggleSidebar();
        TestBed.tick();
      }).not.toThrow();
      expect(store.desktopCollapsed()).toBe(true);
      expect(storage.setItem).toHaveBeenCalled();
    });
  });

  describe.each<[SidebarMode]>([['mini'], ['mobile']])('%s mode', (mode) => {
    beforeEach(() => create(mode));

    it('toggleSidebar toggles sidebarOpen and overlayOpen', () => {
      store.toggleSidebar();
      expect(store.sidebarOpen()).toBe(true);
      expect(store.overlayOpen()).toBe(true);
      expect(store.menuExpanded()).toBe(true);
      expect(store.desktopCollapsed()).toBe(false);

      store.toggleSidebar();
      expect(store.sidebarOpen()).toBe(false);
      expect(store.overlayOpen()).toBe(false);
      expect(store.menuExpanded()).toBe(false);
    });

    it('controls the drawer', () => {
      expect(store.menuControls()).toBe('main-drawer');
    });

    it('closeSidebar closes the overlay', () => {
      store.toggleSidebar();
      store.closeSidebar();
      expect(store.overlayOpen()).toBe(false);
    });

    it('select closes the overlay', () => {
      store.toggleSidebar();
      store.select('notes');
      expect(store.overlayOpen()).toBe(false);
    });

    it('menuExpanded ignores desktopCollapsed', () => {
      store.desktopCollapsed.set(true);
      expect(store.menuExpanded()).toBe(false);
      store.sidebarOpen.set(true);
      expect(store.menuExpanded()).toBe(true);
    });
  });

  describe('railCollapsed', () => {
    it('is true in mini mode regardless of desktopCollapsed', () => {
      create('mini');
      expect(store.railCollapsed()).toBe(true);
      store.desktopCollapsed.set(true);
      expect(store.railCollapsed()).toBe(true);
    });

    it('is false in mobile mode', () => {
      create('mobile');
      store.desktopCollapsed.set(true);
      expect(store.railCollapsed()).toBe(false);
    });
  });

  describe('mode change', () => {
    it('closes the overlay when switching from mobile to mini', () => {
      create('mobile');
      store.toggleSidebar();
      expect(store.overlayOpen()).toBe(true);

      breakpoints.setMode('mini');
      TestBed.tick();
      expect(store.sidebarOpen()).toBe(false);
      expect(store.overlayOpen()).toBe(false);
    });

    it('does not reopen the overlay when returning from full mode', () => {
      create('mini');
      store.toggleSidebar();
      breakpoints.setMode('full');
      TestBed.tick();
      breakpoints.setMode('mini');
      TestBed.tick();
      expect(store.overlayOpen()).toBe(false);
    });

    it('keeps desktopCollapsed across mode changes', () => {
      create('full');
      store.toggleSidebar();
      breakpoints.setMode('mobile');
      TestBed.tick();
      breakpoints.setMode('full');
      TestBed.tick();
      expect(store.desktopCollapsed()).toBe(true);
      expect(store.railCollapsed()).toBe(true);
    });
  });
});
