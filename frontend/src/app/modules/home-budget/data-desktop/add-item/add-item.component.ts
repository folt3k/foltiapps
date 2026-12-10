import { Component, inject, input } from '@angular/core';
import { TuiButton, TuiDialogService } from '@taiga-ui/core';
import { PolymorpheusComponent } from '@taiga-ui/polymorpheus';
import { HomeBudgetCategory } from '@api';
import { HOME_BUDGET_CATEGORY_META } from '../../home-budget.models';
import {
  HomeBudgetAddItemDialogComponent,
  HomeBudgetAddItemDialogData,
} from '../add-item-dialog/add-item-dialog.component';

const ADD_ITEM_DIALOG = new PolymorpheusComponent(HomeBudgetAddItemDialogComponent);

@Component({
  selector: 'fa-home-budget-add-item',
  imports: [TuiButton],
  templateUrl: './add-item.component.html',
  host: {
    class: 'block',
  },
})
export class HomeBudgetAddItemComponent {
  category = input.required<HomeBudgetCategory>();
  revealOnHover = input(true);

  private dialogs = inject(TuiDialogService);

  open(): void {
    const data: HomeBudgetAddItemDialogData = { category: this.category() };
    this.dialogs
      .open<void>(ADD_ITEM_DIALOG, {
        label: `Nowy wydatek – ${HOME_BUDGET_CATEGORY_META[this.category()].label}`,
        size: 's',
        data,
      })
      .subscribe();
  }
}
