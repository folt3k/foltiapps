import { Component, inject } from '@angular/core';
import { filter, switchMap } from 'rxjs';
import { TuiButton, TuiDialogService, TuiNotificationService } from '@taiga-ui/core';
import { TUI_CONFIRM, TuiButtonLoading, TuiConfirmData } from '@taiga-ui/kit';
import { HttpErrorResponse } from '@angular/common/http';
import { ShoppingListService } from '../shopping-list.service';
import { ShoppingListStore } from '../shopping-list.store';

@Component({
  selector: 'fa-shopping-list-toolbar',
  imports: [TuiButton, TuiButtonLoading],
  templateUrl: './toolbar.component.html',
})
export class ShoppingListToolbarComponent {
  store = inject(ShoppingListStore);

  private service = inject(ShoppingListService);
  private dialogs = inject(TuiDialogService);
  private notifications = inject(TuiNotificationService);

  categorize(): void {
    this.service.categorize().subscribe({
      error: (error: unknown) => {
        const message =
          error instanceof HttpErrorResponse && typeof error.error?.message === 'string'
            ? error.error.message
            : 'Nie udało się skategoryzować listy.';
        this.notifications.open(message, { label: 'Błąd kategoryzacji', appearance: 'negative' }).subscribe();
      },
    });
  }

  clearAll(): void {
    const data: TuiConfirmData = {
      content: `Tej operacji nie można cofnąć. Wszystkie produkty (${this.store.items().length}) zostaną usunięte.`,
      yes: 'Wyczyść',
      no: 'Anuluj',
    };

    this.dialogs
      .open<boolean>(TUI_CONFIRM, { label: 'Wyczyścić całą listę?', size: 's', data })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.removeAllItems()),
      )
      .subscribe();
  }
}
