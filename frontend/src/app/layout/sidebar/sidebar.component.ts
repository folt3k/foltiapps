import { CdkTrapFocus } from '@angular/cdk/a11y';
import {
  afterNextRender,
  Component,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
  Injector,
  untracked,
  viewChild,
} from '@angular/core';
import { TuiButton } from '@taiga-ui/core';

import { BrandComponent } from '../brand/brand.component';
import { LayoutStore } from '../layout.store';
import { SidebarNavComponent } from '../sidebar-nav/sidebar-nav.component';

@Component({
  selector: 'fa-sidebar',
  imports: [CdkTrapFocus, TuiButton, BrandComponent, SidebarNavComponent],
  templateUrl: './sidebar.component.html',
  host: {
    class: 'contents',
    '(document:keydown.escape)': 'onEscape()',
  },
})
export class SidebarComponent {
  protected readonly store = inject(LayoutStore);

  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly drawer = viewChild.required<ElementRef<HTMLElement>>('drawer');
  private previousFocus: HTMLElement | null = null;

  constructor() {
    effect(() => {
      const open = this.store.overlayOpen();
      untracked(() => (open ? this.handleOpen() : this.handleClose()));
    });
  }

  protected onEscape(): void {
    if (this.store.overlayOpen()) {
      this.store.closeSidebar();
    }
  }

  private handleOpen(): void {
    const active = this.document.activeElement;
    this.previousFocus = active instanceof HTMLElement ? active : null;
    afterNextRender(() => this.focusFirstItem(), { injector: this.injector });
  }

  private handleClose(): void {
    const previous = this.previousFocus;
    this.previousFocus = null;
    if (!previous) {
      return;
    }
    const active = this.document.activeElement;
    if (!active || active === this.document.body || this.drawer().nativeElement.contains(active)) {
      previous.focus();
    }
  }

  private focusFirstItem(): void {
    const nav = this.drawer().nativeElement.querySelector('nav');
    const target =
      nav?.querySelector<HTMLElement>('[aria-current="page"]') ?? nav?.querySelector<HTMLElement>('button');
    target?.focus();
  }
}
