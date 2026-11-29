import { Component, inject, input } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { TuiButton, TuiDialogService, TuiIcon } from '@taiga-ui/core';
import { PolymorpheusComponent } from '@taiga-ui/polymorpheus';
import { UiExpenserItem } from '../../expenser.store';
import { ExpenserService } from '../../expenser.service';
import {
  ExpenserEditItemDialogComponent,
  ExpenserEditItemDialogData,
} from './edit-item-dialog/edit-item-dialog.component';

const EDIT_ITEM_DIALOG = new PolymorpheusComponent(ExpenserEditItemDialogComponent);

@Component({
  selector: 'fa-expenser-list-item',
  imports: [DecimalPipe, TuiButton, TuiIcon],
  templateUrl: './item.component.html',
})
export class ExpenserListItemComponent {
  expense = input.required<UiExpenserItem>();
  index = input.required<number>();

  private expenserService = inject(ExpenserService);
  private dialogs = inject(TuiDialogService);

  open(): void {
    const data: ExpenserEditItemDialogData = { expense: this.expense() };
    this.dialogs.open<void>(EDIT_ITEM_DIALOG, { label: 'Edycja wydatku', size: 's', data }).subscribe();
  }

  toggleDone(): void {
    this.expenserService.updateItemDoneStatus(this.expense().id, !this.expense().done).subscribe();
  }
}
