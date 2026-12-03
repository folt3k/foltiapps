import { TUI_DARK_MODE, TuiButton } from '@taiga-ui/core';
import { Component, computed, inject } from '@angular/core';

import { LayoutStore } from '../layout.store';
import { CurrentUserStore } from '../../shared/current-user/current-user.store';

@Component({
  selector: 'fa-header',
  imports: [TuiButton],
  templateUrl: './header.component.html',
})
export class HeaderComponent {
  protected readonly store = inject(LayoutStore);
  protected readonly darkMode = inject(TUI_DARK_MODE);
  protected readonly currentUser = inject(CurrentUserStore);

  protected readonly title = computed(
    () => this.store.items.find((item) => item.id === this.store.active())?.label ?? '',
  );

  protected toggleTheme(): void {
    this.darkMode.update((dark) => !dark);
  }
}
