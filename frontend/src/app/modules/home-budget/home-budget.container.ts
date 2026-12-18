import { Component, inject, OnInit, signal } from '@angular/core';
import { TuiButton, TuiIcon } from '@taiga-ui/core';
import { HomeBudgetService } from './home-budget.service';
import { HomeBudgetStore } from './home-budget.store';
import { HomeBudgetPeriodSwitcherComponent } from './period-switcher/period-switcher.component';
import { HomeBudgetAddPeriodComponent } from './add-period/add-period.component';
import { HomeBudgetDataDesktopComponent } from './data-desktop/data-desktop.component';
import { HomeBudgetDataMobileComponent } from './data-mobile/data-mobile.component';
import { HomeBudgetFilterComponent } from './filter/filter.component';
import { HomeBudgetSkeletonComponent } from './skeleton/skeleton.component';
import { HomeBudgetTableSkeletonComponent } from './table-skeleton/table-skeleton.component';
import { DatePipe } from '@angular/common';
import { HOME_BUDGET_EMPTY_ADD_PERIOD_ID } from './home-budget.const';

@Component({
  selector: 'fa-home-budget',
  imports: [
    TuiButton,
    TuiIcon,
    HomeBudgetPeriodSwitcherComponent,
    HomeBudgetAddPeriodComponent,
    HomeBudgetDataDesktopComponent,
    HomeBudgetDataMobileComponent,
    HomeBudgetFilterComponent,
    HomeBudgetSkeletonComponent,
    HomeBudgetTableSkeletonComponent,
    DatePipe,
  ],
  templateUrl: './home-budget.container.html',
})
export class HomeBudgetContainer implements OnInit {
  private service = inject(HomeBudgetService);
  public store = inject(HomeBudgetStore);

  readonly emptyAddPeriodId = HOME_BUDGET_EMPTY_ADD_PERIOD_ID;
  loadError = signal(false);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loadError.set(false);
    this.service.init().subscribe({
      next: () => {
        this.store.setInitialized();
      },
      error: () => {
        this.loadError.set(true);
      },
    });
  }
}
