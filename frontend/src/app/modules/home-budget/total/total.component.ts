import { Component, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { HomeBudgetStore } from '../home-budget.store';

@Component({
  selector: 'fa-home-budget-total',
  imports: [DecimalPipe],
  templateUrl: './total.component.html',
  host: {
    class: 'block',
  },
})
export class HomeBudgetTotalComponent {
  store = inject(HomeBudgetStore);
}
