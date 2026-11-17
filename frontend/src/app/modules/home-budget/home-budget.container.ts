import { Component, inject, OnInit, signal } from '@angular/core';
import { TuiButton, TuiLoader } from '@taiga-ui/core';
import { HomeBudgetService } from './home-budget.service';
import { HomeBudgetStore } from './home-budget.store';
import { HomeBudgetMonthSwitcherComponent } from './month-switcher/month-switcher.component';
import { HomeBudgetTableComponent } from './table/table.component';

@Component({
  selector: 'fa-home-budget',
  imports: [TuiLoader, TuiButton, HomeBudgetMonthSwitcherComponent, HomeBudgetTableComponent],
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
    this.service.loadItems().subscribe({
      next: () => {
        this.store.setInitialized();
      },
      error: () => {
        this.loadError.set(true);
      },
    });
  }
}
