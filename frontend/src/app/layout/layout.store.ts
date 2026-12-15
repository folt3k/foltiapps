import { computed, inject, Service, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';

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

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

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
    this.sidebarOpen.update((open) => !open);
  }

  closeSidebar(): void {
    this.sidebarOpen.set(false);
  }
}
