import { BreakpointObserver } from '@angular/cdk/layout';
import { computed, effect, inject, Service, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';

import { SidebarMode, TABLET_QUERY, WIDE_QUERY } from './layout.breakpoints';

const COLLAPSED_KEY = 'layout.sidebarCollapsed';

export interface NavItem {
  readonly id: string;
  readonly label: string;
  readonly path: string;
  readonly icon: string;
}

@Service()
export class LayoutStore {
  readonly items: NavItem[] = [
    { id: 'tasks', label: 'Lista zadań', path: 'zadania', icon: '@tui.list-checks' },
    { id: 'shopping-list', label: 'Lista zakupów', path: 'lista-zakupow', icon: '@tui.shopping-cart' },
    { id: 'home-budget', label: 'Budżet domowy', path: 'budzet-domowy', icon: '@tui.piggy-bank' },
    { id: 'notes', label: 'Notatki', path: 'notatki', icon: '@tui.notebook-pen' },
    { id: 'expenser', label: 'Planowanie wydatków', path: 'planowanie-wydatkow', icon: '@tui.wallet' },
  ];
  readonly sidebarOpen = signal(false);

  private router = inject(Router);
  private breakpointObserver = inject(BreakpointObserver);

  private readonly breakpoints = toSignal(
    this.breakpointObserver.observe([TABLET_QUERY, WIDE_QUERY]).pipe(map((state) => state.breakpoints)),
    {
      initialValue: {
        [TABLET_QUERY]: this.breakpointObserver.isMatched(TABLET_QUERY),
        [WIDE_QUERY]: this.breakpointObserver.isMatched(WIDE_QUERY),
      },
    },
  );

  readonly mode = computed<SidebarMode>(() => {
    const matches = this.breakpoints();
    if (matches[WIDE_QUERY]) {
      return 'full';
    }
    return matches[TABLET_QUERY] ? 'mini' : 'mobile';
  });

  readonly desktopCollapsed = signal(this.readCollapsed());

  readonly railCollapsed = computed(
    () => this.mode() === 'mini' || (this.mode() === 'full' && this.desktopCollapsed()),
  );

  readonly overlayOpen = computed(() => this.mode() !== 'full' && this.sidebarOpen());

  readonly menuExpanded = computed(() =>
    this.mode() === 'full' ? !this.desktopCollapsed() : this.sidebarOpen(),
  );

  readonly menuControls = computed(() => (this.mode() === 'full' ? 'main-sidebar' : 'main-drawer'));

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  constructor() {
    effect(() => {
      this.mode();
      untracked(() => this.sidebarOpen.set(false));
    });
  }

  readonly active = computed(() => {
    const segment = this.url().split(/[/?#]/)[1] ?? '';
    return this.items.find((item) => item.path === segment)?.id ?? '';
  });

  select(id: string): void {
    const item = this.items.find((navItem) => navItem.id === id);
    if (item) {
      this.router.navigate([item.path]);
    }
    this.sidebarOpen.set(false);
  }

  toggleSidebar(): void {
    if (this.mode() === 'full') {
      this.desktopCollapsed.update((collapsed) => !collapsed);
      this.writeCollapsed(this.desktopCollapsed());
      return;
    }
    this.sidebarOpen.update((open) => !open);
  }

  closeSidebar(): void {
    this.sidebarOpen.set(false);
  }

  private readCollapsed(): boolean {
    try {
      return globalThis.localStorage?.getItem(COLLAPSED_KEY) === 'true';
    } catch {
      return false;
    }
  }

  private writeCollapsed(collapsed: boolean): void {
    try {
      globalThis.localStorage?.setItem(COLLAPSED_KEY, String(collapsed));
    } catch {
      return;
    }
  }
}
