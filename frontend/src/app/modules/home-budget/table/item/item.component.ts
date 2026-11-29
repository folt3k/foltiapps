import { Component, inject, input, output } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { TuiDialogService } from '@taiga-ui/core';
import { PolymorpheusComponent } from '@taiga-ui/polymorpheus';
import { UiHomeBudgetItem } from '../../home-budget.store';
import {
  HomeBudgetEditItemDialogComponent,
  HomeBudgetEditItemDialogData,
  HomeBudgetEditItemDialogResult,
} from './edit-item-dialog/edit-item-dialog.component';

const EDIT_ITEM_DIALOG = new PolymorpheusComponent(HomeBudgetEditItemDialogComponent);

@Component({
  selector: 'fa-home-budget-item',
  imports: [DecimalPipe],
  templateUrl: './item.component.html',
})
export class HomeBudgetItemComponent {
  item = input.required<UiHomeBudgetItem>();
  detached = output<void>();

  private dialogs = inject(TuiDialogService);

  open(): void {
    const data: HomeBudgetEditItemDialogData = { item: this.item() };
    this.dialogs
      .open<HomeBudgetEditItemDialogResult>(EDIT_ITEM_DIALOG, { label: 'Edycja wydatku', size: 's', data })
      .subscribe((result) => {
        if (result === 'removed') {
          this.detached.emit();
        }
      });
  }
}
