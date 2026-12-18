import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TuiHint, TuiIcon } from '@taiga-ui/core';
import { map } from 'rxjs';

import { LayoutStore } from '../layout.store';

const HOVER_QUERY = '(hover: hover)';

@Component({
  selector: 'fa-sidebar-nav',
  imports: [TuiHint, TuiIcon],
  templateUrl: './sidebar-nav.component.html',
  host: { class: 'flex min-h-0 flex-1 flex-col' },
})
export class SidebarNavComponent {
  readonly collapsed = input(false);

  protected readonly store = inject(LayoutStore);
  private readonly breakpointObserver = inject(BreakpointObserver);

  protected readonly canHover = toSignal(
    this.breakpointObserver.observe(HOVER_QUERY).pipe(map((state) => state.matches)),
    { initialValue: this.breakpointObserver.isMatched(HOVER_QUERY) },
  );
}
