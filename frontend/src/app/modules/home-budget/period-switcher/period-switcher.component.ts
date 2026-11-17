import { Component, inject, signal } from '@angular/core';
import { TuiButton } from '@taiga-ui/core';
import { HomeBudgetService } from '../home-budget.service';
import { HomeBudgetStore } from '../home-budget.store';
import { HomeBudgetAddPeriodComponent } from '../add-period/add-period.component';
import { HOME_BUDGET_PERIOD_HEADING_ID } from '../home-budget.models';

@Component({
  selector: 'fa-home-budget-period-switcher',
  imports: [TuiButton, HomeBudgetAddPeriodComponent],
  templateUrl: './period-switcher.component.html',
})
export class HomeBudgetPeriodSwitcherComponent {
  store = inject(HomeBudgetStore);
  readonly headingId = HOME_BUDGET_PERIOD_HEADING_ID;
  loadError = signal(false);

  private service = inject(HomeBudgetService);

  changePeriod(offset: number): void {
    this.loadError.set(false);
    this.service.changePeriod(offset).subscribe({
      error: () => {
        this.loadError.set(true);
      },
    });
  }
}
