import { Component, DOCUMENT, EnvironmentInjector, inject, signal } from '@angular/core';
import { TuiButton, TuiDialogService, TuiIcon } from '@taiga-ui/core';
import { PolymorpheusComponent } from '@taiga-ui/polymorpheus';
import { HomeBudgetService } from '../home-budget.service';
import { HomeBudgetStore } from '../home-budget.store';
import { HomeBudgetAddPeriodComponent } from '../add-period/add-period.component';
import { HOME_BUDGET_PERIOD_HEADING_ID } from '../home-budget.const';
import { focusHeadingIfLost } from '../home-budget.utils';
import {
  HomeBudgetEditPeriodDialogComponent,
  HomeBudgetEditPeriodDialogData,
  HomeBudgetEditPeriodDialogResult,
} from '../edit-period-dialog/edit-period-dialog.component';

const EDIT_PERIOD_DIALOG = new PolymorpheusComponent(HomeBudgetEditPeriodDialogComponent);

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
  private dialogs = inject(TuiDialogService);
  private document = inject(DOCUMENT);
  private environmentInjector = inject(EnvironmentInjector);

  changePeriod(offset: number): void {
    this.loadError.set(false);
    this.service.changePeriod(offset).subscribe({
      error: () => {
        this.loadError.set(true);
      },
    });
  }

  openEdit(): void {
    const period = this.store.selectedPeriod();
    if (!period) {
      return;
    }
    const data: HomeBudgetEditPeriodDialogData = { period };
    this.dialogs
      .open<HomeBudgetEditPeriodDialogResult>(EDIT_PERIOD_DIALOG, { label: 'Edycja okresu', size: 's', data })
      .subscribe({
        complete: () => {
          focusHeadingIfLost(this.document, this.environmentInjector);
        },
      });
  }
}
