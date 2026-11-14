import { Component } from '@angular/core';
import { TuiButton } from '@taiga-ui/core';
import { TuiShrinkWrap, TuiToastDirective, TuiToastOptions } from '@taiga-ui/kit';
import { TuiPortalContext } from '@taiga-ui/cdk/portals';
import { injectContext } from '@taiga-ui/polymorpheus';

export interface ShoppingListUndoToastData {
  message: string;
  undo: () => void;
}

@Component({
  selector: 'fa-shopping-list-undo-toast',
  imports: [TuiButton, TuiToastDirective, TuiShrinkWrap],
  templateUrl: './undo-toast.component.html',
})
export class ShoppingListUndoToastComponent {
  protected context = injectContext<TuiPortalContext<TuiToastOptions<ShoppingListUndoToastData>>>();

  undo(): void {
    this.context.data?.undo();
    this.context.$implicit.complete();
  }
}
