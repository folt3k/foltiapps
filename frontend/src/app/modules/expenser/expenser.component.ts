import { Component, input, signal } from '@angular/core';
import { ExpenserBudgetComponent } from './budget/budget.component';
import { ExpenserListComponent } from './list/list.component';
import { Expense } from './expenser.models';

@Component({
  selector: 'fa-expenser',
  imports: [ExpenserBudgetComponent, ExpenserListComponent],
  templateUrl: './expenser.component.html',
})
export class ExpenserComponent {
  expenses = signal<Expense[]>([
    {
      id: '1',
      amount: 2000,
      name: 'Procesor',
      completed: true,
    },
    {
      id: '2',
      amount: 4050,
      name: 'Kanapa do salonu',
      completed: false,
    },
    {
      id: '3',
      amount: 1000,
      name: 'Nosidełko',
      completed: false,
    },
  ]);
}
