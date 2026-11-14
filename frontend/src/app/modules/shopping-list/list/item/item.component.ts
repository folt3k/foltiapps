import { Component, computed, DestroyRef, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Subscription, timer } from 'rxjs';
import { TuiButton, TuiCheckbox, TuiDataList, TuiDropdown } from '@taiga-ui/core';
import { TuiBadge } from '@taiga-ui/kit';
import { UiShoppingListItem } from '../../shopping-list.store';
import { ShoppingListService } from '../../shopping-list.service';
import { ShoppingListSoundService } from '../../shopping-list-sound.service';
import { parseShoppingItemName } from '../../shopping-list.utils';
import { ShoppingListEditItemComponent } from './edit-item/edit-item.component';
import { PolymorpheusComponent } from '@taiga-ui/polymorpheus';
import { ToastService } from '../../../../shared/services/toast.service';
import { ShoppingListUndoToastComponent, ShoppingListUndoToastData } from './undo-toast/undo-toast.component';

const MOVE_DELAY_MS = 200;
const UNDO_TOAST = new PolymorpheusComponent(ShoppingListUndoToastComponent);

@Component({
  selector: 'fa-shopping-list-item',
  imports: [
    FormsModule,
    TuiButton,
    TuiCheckbox,
    TuiDropdown,
    TuiDataList,
    TuiBadge,
    ShoppingListEditItemComponent,
  ],
  templateUrl: './item.component.html',
})
export class ShoppingListItemComponent {
  item = input.required<UiShoppingListItem>();

  editing = signal(false);
  isEditMenuOpen = signal(false);
  pendingDone = signal(false);

  isDone = computed(() => this.item().done || this.pendingDone());
  nameParts = computed(() => parseShoppingItemName(this.item().name));

  private shoppingListService = inject(ShoppingListService);
  private sound = inject(ShoppingListSoundService);
  private toast = inject(ToastService);
  private destroyRef = inject(DestroyRef);
  private pendingCheck: Subscription | null = null;

  toggleDone(): void {
    const { id, name, done } = this.item();

    if (done) {
      this.shoppingListService.updateItemDoneStatus(id, false).subscribe();
      return;
    }
    if (this.pendingCheck) {
      this.cancelPendingCheck();
      this.pendingDone.set(false);
      return;
    }

    this.pendingDone.set(true);
    this.sound.playCheck();
    this.pendingCheck = timer(MOVE_DELAY_MS)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.pendingCheck = null;
        this.shoppingListService.updateItemDoneStatus(id, true).subscribe({
          next: () => this.showUndoToast(id, name),
          error: () => this.pendingDone.set(false),
        });
      });
  }

  startEdit(): void {
    this.editing.set(true);
  }

  remove(): void {
    this.shoppingListService.removeItem(this.item().id).subscribe();
  }

  private showUndoToast(id: number, name: string): void {
    const data: ShoppingListUndoToastData = {
      message: `Ukończono: ${name}`,
      undo: () => this.shoppingListService.updateItemDoneStatus(id, false).subscribe(),
    };
    this.toast.open(UNDO_TOAST, { data });
  }

  private cancelPendingCheck(): void {
    this.pendingCheck?.unsubscribe();
    this.pendingCheck = null;
  }
}
