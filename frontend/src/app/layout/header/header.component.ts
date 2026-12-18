import { TuiButton, TuiDataList, TuiDropdown, TuiIcon } from '@taiga-ui/core';
import { Component, computed, inject, signal } from '@angular/core';

import { BrandComponent } from '../brand/brand.component';
import { LayoutStore } from '../layout.store';
import { CurrentUserStore } from '../../shared/current-user/current-user.store';
import { AuthService } from '../../shared/auth/auth.service';

@Component({
  selector: 'fa-header',
  imports: [TuiButton, TuiDropdown, TuiDataList, TuiIcon, BrandComponent],
  templateUrl: './header.component.html',
})
export class HeaderComponent {
  protected readonly store = inject(LayoutStore);
  protected readonly currentUser = inject(CurrentUserStore);

  private auth = inject(AuthService);

  protected readonly menuOpen = signal(false);

  protected readonly menuLabel = computed(() => {
    if (this.store.mode() !== 'full') {
      return 'Otwórz menu';
    }
    return this.store.desktopCollapsed() ? 'Rozwiń menu' : 'Zwiń menu';
  });

  protected readonly title = computed(
    () => this.store.items.find((item) => item.id === this.store.active())?.label ?? '',
  );

  protected readonly initials = computed(() =>
    (this.currentUser.user()?.name ?? '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join(''),
  );

  protected logout(): void {
    this.menuOpen.set(false);
    this.auth.logout().subscribe();
  }
}
