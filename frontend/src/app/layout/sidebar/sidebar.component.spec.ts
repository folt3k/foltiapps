import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Component } from '@angular/core';
import { provideTaiga } from '@taiga-ui/core';
import { BehaviorSubject, map, Observable } from 'rxjs';
import { SidebarMode, TABLET_QUERY, WIDE_QUERY } from '../layout.breakpoints';
import { LayoutStore } from '../layout.store';
import { SidebarComponent } from './sidebar.component';

@Component({ template: '' })
class EmptyComponent {}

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

describe('SidebarComponent', () => {
  let fixture: ComponentFixture<SidebarComponent>;
  let el: HTMLElement;
  let store: LayoutStore;
  let breakpoints: FakeBreakpointObserver;
  let opener: HTMLButtonElement;

  const create = async (mode: SidebarMode): Promise<void> => {
    breakpoints.setMode(mode);
    store = TestBed.inject(LayoutStore);
    fixture = TestBed.createComponent(SidebarComponent);
    el = fixture.nativeElement;
    document.body.appendChild(el);
    await fixture.whenStable();
  };

  const sidebar = (): HTMLElement => el.querySelector('#main-sidebar')!;
  const drawer = (): HTMLElement => el.querySelector('#main-drawer')!;
  const backdrop = (): HTMLButtonElement | null =>
    el.querySelector<HTMLButtonElement>('button[aria-label="Zamknij menu"]');
  const pressEscape = async (): Promise<void> => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();
  };
  const settle = async (): Promise<void> => {
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  };

  beforeEach(async () => {
    vi.stubGlobal('localStorage', createMemoryStorage());
    breakpoints = new FakeBreakpointObserver();
    opener = document.createElement('button');
    opener.textContent = 'Opener';
    document.body.appendChild(opener);
    await TestBed.configureTestingModule({
      imports: [SidebarComponent],
      providers: [
        provideTaiga(),
        provideRouter([{ path: '**', component: EmptyComponent }]),
        { provide: BreakpointObserver, useValue: breakpoints },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    opener.remove();
    el?.remove();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe('in full mode', () => {
    beforeEach(() => create('full'));

    it('renders the expanded sidebar in the flow', () => {
      expect(sidebar().classList.contains('w-72')).toBe(true);
      expect(sidebar().classList.contains('w-20')).toBe(false);
      expect(sidebar().querySelectorAll('nav button span.opacity-0').length).toBe(0);
    });

    it('renders a collapsed rail after toggling', async () => {
      store.toggleSidebar();
      await fixture.whenStable();

      expect(sidebar().classList.contains('w-20')).toBe(true);
      expect(sidebar().classList.contains('w-72')).toBe(false);
      expect(sidebar().querySelectorAll('nav button span.opacity-0').length).toBe(store.items.length);
      expect(backdrop()).toBeNull();
      expect(drawer().hasAttribute('inert')).toBe(true);
    });

    it('escape does nothing', async () => {
      const close = vi.spyOn(store, 'closeSidebar');
      await pressEscape();

      expect(close).not.toHaveBeenCalled();
      expect(store.desktopCollapsed()).toBe(false);
    });
  });

  describe('in mini mode', () => {
    beforeEach(() => create('mini'));

    it('renders the rail collapsed', () => {
      expect(sidebar().classList.contains('w-20')).toBe(true);
      expect(sidebar().querySelectorAll('nav button span.opacity-0').length).toBe(store.items.length);
    });

    it('opens the drawer as an overlay', async () => {
      store.toggleSidebar();
      await settle();

      expect(backdrop()).not.toBeNull();
      expect(drawer().classList.contains('translate-x-0')).toBe(true);
      expect(drawer().hasAttribute('inert')).toBe(false);
      expect(drawer().querySelectorAll('nav button span.opacity-0').length).toBe(0);
    });
  });

  describe('in mobile mode', () => {
    beforeEach(() => create('mobile'));

    it('renders a closed, inert drawer dialog', () => {
      expect(drawer().getAttribute('role')).toBe('dialog');
      expect(drawer().getAttribute('aria-modal')).toBe('true');
      expect(drawer().getAttribute('aria-label')).toBe('Panel menu');
      expect(drawer().hasAttribute('inert')).toBe(true);
      expect(drawer().classList.contains('translate-x-0')).toBe(false);
      expect(backdrop()).toBeNull();
    });

    it('keeps the main navigation label inside the drawer', () => {
      expect(drawer().querySelector('nav')?.getAttribute('aria-label')).toBe('Menu główne');
      expect(sidebar().querySelector('nav')?.getAttribute('aria-label')).toBe('Menu główne');
    });

    it('hides the drawer close button below the tablet breakpoint', () => {
      const close = drawer().querySelector<HTMLButtonElement>('button[aria-controls="main-drawer"]')!;
      expect(close.textContent?.trim()).toBe('Zamknij menu');
      expect(close.getAttribute('aria-expanded')).toBe('true');
      expect(close.parentElement?.classList.contains('hidden')).toBe(true);
      expect(close.parentElement?.classList.contains('md:flex')).toBe(true);
    });

    it('closes the overlay with the drawer close button', async () => {
      store.toggleSidebar();
      await settle();

      drawer().querySelector<HTMLButtonElement>('button[aria-controls="main-drawer"]')!.click();
      await fixture.whenStable();

      expect(store.overlayOpen()).toBe(false);
      expect(drawer().hasAttribute('inert')).toBe(true);
    });

    it('closes the overlay on backdrop click', async () => {
      store.toggleSidebar();
      await settle();

      backdrop()!.click();
      await fixture.whenStable();

      expect(store.overlayOpen()).toBe(false);
      expect(backdrop()).toBeNull();
      expect(drawer().hasAttribute('inert')).toBe(true);
    });

    it('closes the overlay on escape when open', async () => {
      store.toggleSidebar();
      await settle();

      await pressEscape();

      expect(store.overlayOpen()).toBe(false);
    });

    it('ignores escape when the overlay is closed', async () => {
      const close = vi.spyOn(store, 'closeSidebar');

      await pressEscape();

      expect(close).not.toHaveBeenCalled();
    });

    it('closes the overlay when the brand is clicked', async () => {
      store.toggleSidebar();
      await settle();

      drawer().querySelector<HTMLElement>('fa-brand')!.click();
      await fixture.whenStable();

      expect(store.overlayOpen()).toBe(false);
    });

    it('closes the overlay when a nav item is clicked', async () => {
      store.toggleSidebar();
      await settle();

      drawer().querySelector<HTMLButtonElement>('nav button')!.click();
      await fixture.whenStable();

      expect(store.overlayOpen()).toBe(false);
    });

    it('focuses the first nav item after opening', async () => {
      opener.focus();
      store.toggleSidebar();
      await settle();

      expect(document.activeElement).toBe(drawer().querySelector('nav button'));
    });

    it('focuses the active nav item after opening', async () => {
      store.select('notes');
      await settle();
      opener.focus();
      store.toggleSidebar();
      await settle();

      expect(document.activeElement).toBe(drawer().querySelector('nav [aria-current="page"]'));
      expect(document.activeElement?.textContent?.trim()).toBe('Notatki');
    });

    it('restores focus to the opener after closing', async () => {
      opener.focus();
      store.toggleSidebar();
      await settle();

      await pressEscape();
      await settle();

      expect(document.activeElement).toBe(opener);
    });

    it('does not steal focus moved outside the drawer before closing', async () => {
      const other = document.createElement('button');
      document.body.appendChild(other);
      opener.focus();
      store.toggleSidebar();
      await settle();

      other.focus();
      store.closeSidebar();
      await settle();

      expect(document.activeElement).toBe(other);
      other.remove();
    });

    it('closes the overlay when the mode changes', async () => {
      store.toggleSidebar();
      await settle();

      breakpoints.setMode('mini');
      await settle();

      expect(store.overlayOpen()).toBe(false);
      expect(backdrop()).toBeNull();
    });
  });
});
