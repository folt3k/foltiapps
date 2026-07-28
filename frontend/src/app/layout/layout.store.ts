import { Service, signal } from '@angular/core';

export interface NavItem {
  readonly id: string;
  readonly label: string;
  readonly icon: string;
}

@Service()
export class LayoutStore {
  readonly items: NavItem[] = [
    { id: 'notatki', label: 'Notatki', icon: '@tui.notebook-pen' },
    { id: 'wydatki', label: 'Wydatki miesięczne', icon: '@tui.wallet' },
    { id: 'zadania', label: 'Lista zadań', icon: '@tui.list-checks' },
  ];

  /** Currently selected navigation item. */
  readonly active = signal<string>(this.items[0].id);

  /** Whether the off-canvas sidebar is open on small screens. */
  readonly sidebarOpen = signal(false);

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
}
