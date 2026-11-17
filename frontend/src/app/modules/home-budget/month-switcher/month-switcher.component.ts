import { Component, inject, signal } from '@angular/core';
import { TuiButton } from '@taiga-ui/core';
import { HomeBudgetService } from '../home-budget.service';
import { HomeBudgetStore } from '../home-budget.store';

@Component({
  selector: 'fa-home-budget-month-switcher',
  imports: [TuiButton],
  templateUrl: './month-switcher.component.html',
})
export class HomeBudgetMonthSwitcherComponent {
  store = inject(HomeBudgetStore);
  loadError = signal(false);

  private service = inject(HomeBudgetService);

  changeMonth(offset: number): void {
    this.loadError.set(false);
    this.service.changeMonth(offset).subscribe({
      error: () => {
        this.loadError.set(true);
      },
    });
  }
}
