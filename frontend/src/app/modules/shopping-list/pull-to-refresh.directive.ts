import { Directive, ElementRef, inject, input, output, signal } from '@angular/core';

export const PULL_TO_REFRESH_THRESHOLD = 70;
const MAX_PULL = 110;

/**
 * Emits `refreshed` when the user drags the scroll container down past the threshold
 * while it is already scrolled to the top (touch devices only).
 */
@Directive({
  selector: '[faPullToRefresh]',
  exportAs: 'faPullToRefresh',
  host: {
    '(touchstart)': 'onTouchStart($event)',
    '(touchmove)': 'onTouchMove($event)',
    '(touchend)': 'onTouchEnd()',
    '(touchcancel)': 'reset()',
  },
})
export class PullToRefreshDirective {
  refreshing = input(false);
  refreshed = output<void>();

  readonly pull = signal(0);
  readonly threshold = PULL_TO_REFRESH_THRESHOLD;

  private el = inject<ElementRef<HTMLElement>>(ElementRef);
  private startY: number | null = null;

  protected onTouchStart(event: TouchEvent): void {
    if (this.refreshing() || this.scrollParent().scrollTop > 0) {
      this.startY = null;
      return;
    }
    this.startY = event.touches[0].clientY;
  }

  protected onTouchMove(event: TouchEvent): void {
    if (this.startY === null) {
      return;
    }
    const delta = event.touches[0].clientY - this.startY;
    this.pull.set(delta > 0 ? Math.min(delta / 2, MAX_PULL) : 0);
  }

  protected onTouchEnd(): void {
    if (this.startY !== null && this.pull() >= this.threshold) {
      this.refreshed.emit();
    }
    this.reset();
  }

  protected reset(): void {
    this.startY = null;
    this.pull.set(0);
  }

  private scrollParent(): HTMLElement {
    let node = this.el.nativeElement.parentElement;
    while (node) {
      const { overflowY } = getComputedStyle(node);
      if (overflowY === 'auto' || overflowY === 'scroll') {
        return node;
      }
      node = node.parentElement;
    }
    return document.scrollingElement as HTMLElement;
  }
}
