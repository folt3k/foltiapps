import { Component, inject } from '@angular/core';
import { HomeBudgetStore } from '../home-budget.store';
import { HomeBudgetTotalComponent } from '../total/total.component';
import { HomeBudgetCategorySectionComponent } from './category-section/category-section.component';

@Component({
  selector: 'fa-home-budget-data-mobile',
  imports: [HomeBudgetTotalComponent, HomeBudgetCategorySectionComponent],
  templateUrl: './data-mobile.component.html',
  host: {
    class: 'block',
  },
})
export class HomeBudgetDataMobileComponent {
  store = inject(HomeBudgetStore);
}
