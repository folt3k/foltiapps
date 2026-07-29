import { Component, computed, input } from '@angular/core';
import { Expense } from '../expenser.models';
import { ExpenserListItemComponent } from './item/item.component';

@Component({
  selector: 'fa-expenser-list',
  imports: [ExpenserListItemComponent],
  templateUrl: './list.component.html',
})
export class ExpenserListComponent {
  expenses = input<Expense[]>([]);

  sortedExpenses = computed(() => {
    const list = this.expenses();
    const pending = list.filter((e) => !e.completed);
    const completed = list.filter((e) => e.completed);
    return [...pending, ...completed];
  });
}
