import { Component, inject, signal } from '@angular/core';
import { filter, switchMap } from 'rxjs';
import { TuiButton, TuiDialogService } from '@taiga-ui/core';
import { TUI_CONFIRM, TuiConfirmData } from '@taiga-ui/kit';
import { ExpenserListItemComponent } from './item/item.component';
import { ExpenserListAddItemComponent } from './add-item/add-item.component';
import { ExpenserStore } from '../expenser.store';
import { ExpenserService } from '../expenser.service';

@Component({
  selector: 'fa-expenser-list',
  imports: [ExpenserListItemComponent, ExpenserListAddItemComponent, TuiButton],
  templateUrl: './list.component.html',
})
export class ExpenserListComponent {
  adding = signal(false);

  store = inject(ExpenserStore);

  private service = inject(ExpenserService);
  private dialogs = inject(TuiDialogService);

  clearAll(): void {
    const data: TuiConfirmData = {
      content: `Tej operacji nie można cofnąć. Wszystkie wydatki (${this.store.items().length}) zostaną usunięte.`,
      yes: 'Usuń',
      no: 'Anuluj',
    };

    this.dialogs
      .open<boolean>(TUI_CONFIRM, { label: 'Usunąć wszystkie wydatki?', size: 's', data })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.removeAllItems()),
      )
      .subscribe();
  }
}
