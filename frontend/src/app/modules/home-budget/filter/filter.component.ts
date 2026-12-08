import { Component, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TuiInput, TuiTextfield } from '@taiga-ui/core';
import { HomeBudgetStore } from '../home-budget.store';

@Component({
  selector: 'fa-home-budget-filter',
  imports: [ReactiveFormsModule, TuiTextfield, TuiInput],
  templateUrl: './filter.component.html',
})
export class HomeBudgetFilterComponent {
  private store = inject(HomeBudgetStore);

  filterControl = new FormControl(this.store.filter(), { nonNullable: true });

  constructor() {
    this.filterControl.valueChanges.pipe(takeUntilDestroyed()).subscribe((value) => {
      this.store.setFilter(value);
    });
  }
}
