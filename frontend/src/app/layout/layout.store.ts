import { effect, inject, Service, signal } from '@angular/core';
import { Router } from '@angular/router';

export interface NavItem {
  readonly id: string;
  readonly label: string;
  readonly path: string;
  readonly icon: string;
}

@Service()
export class LayoutStore {
  readonly items: NavItem[] = [
    { id: 'notes', label: 'Notatki', path: 'notatki', icon: '@tui.notebook-pen' },
    { id: 'expenser', label: 'Wydatki miesięczne', path: 'wydatki-miesieczne', icon: '@tui.wallet' },
    { id: 'shopping-list', label: 'Lista zakupów', path: 'lista-zakupow', icon: '@tui.shopping-cart' },
    { id: 'tasks', label: 'Lista zadań', path: 'zadania', icon: '@tui.list-checks' },
    { id: 'home-budget', label: 'Budżet domowy', path: 'budzet-domowy', icon: '@tui.piggy-bank' },
  ];
  readonly active = signal<string>('');
  readonly sidebarOpen = signal(false);

  private router = inject(Router);

  constructor() {
    effect(() => {
      this.navigateToActive();
    });
  }

  select(id: string): void {
    this.active.set(id);
    this.sidebarOpen.set(false);
  }

  toggleSidebar(): void {
    this.sidebarOpen.update((open) => !open);
  }

  closeSidebar(): void {
    this.sidebarOpen.set(false);
  }

  private navigateToActive(): void {
    const activeItem = this.items.find((item) => item.id === this.active());
    if (activeItem) {
      this.router.navigate([activeItem.path]);
    }
  }
}
