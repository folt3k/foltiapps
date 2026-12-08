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
}
