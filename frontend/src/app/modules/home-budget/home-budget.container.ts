import { Component, inject, OnInit, signal } from '@angular/core';
import { TuiButton, TuiIcon, TuiLoader } from '@taiga-ui/core';
import { HomeBudgetService } from './home-budget.service';
import { HomeBudgetStore } from './home-budget.store';
import { HomeBudgetPeriodSwitcherComponent } from './period-switcher/period-switcher.component';
import { HomeBudgetAddPeriodComponent } from './add-period/add-period.component';
import { HomeBudgetTableComponent } from './table/table.component';
import { HomeBudgetFilterComponent } from './filter/filter.component';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'fa-home-budget',
  imports: [
    TuiLoader,
    TuiButton,
    TuiIcon,
    HomeBudgetPeriodSwitcherComponent,
    HomeBudgetAddPeriodComponent,
    HomeBudgetTableComponent,
    HomeBudgetFilterComponent,
    DatePipe,
  ],
  templateUrl: './home-budget.container.html',
})
export class HomeBudgetContainer implements OnInit {
  private service = inject(HomeBudgetService);
  public store = inject(HomeBudgetStore);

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
