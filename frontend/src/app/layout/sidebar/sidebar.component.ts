import { TuiIcon } from '@taiga-ui/core';
import { Component, inject } from '@angular/core';

import { LayoutStore } from '../layout.store';

@Component({
  selector: 'fa-sidebar',
  imports: [TuiIcon],
  templateUrl: './sidebar.component.html',
})
export class SidebarComponent {
  protected readonly store = inject(LayoutStore);

  protected itemClass(id: string): string {
    return this.store.active() === id
      ? 'bg-primary-600 text-white'
      : 'text-content-muted hover:bg-surface-hover hover:text-content';
  }
}
