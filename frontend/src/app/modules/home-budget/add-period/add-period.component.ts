import { afterNextRender, Component, DOCUMENT, EnvironmentInjector, inject, input } from '@angular/core';
import { TuiDay } from '@taiga-ui/cdk';
import { TuiButton, TuiDialogService } from '@taiga-ui/core';
import { PolymorpheusComponent } from '@taiga-ui/polymorpheus';
import { HomeBudgetStore } from '../home-budget.store';
import { HOME_BUDGET_PERIOD_HEADING_ID, suggestNextPeriodRange } from '../home-budget.models';
import {
  HomeBudgetAddPeriodDialogComponent,
  HomeBudgetAddPeriodDialogData,
} from '../add-period-dialog/add-period-dialog.component';

const ADD_PERIOD_DIALOG = new PolymorpheusComponent(HomeBudgetAddPeriodDialogComponent);

@Component({
  selector: 'fa-home-budget-add-period',
  imports: [TuiButton],
  templateUrl: './add-period.component.html',
})
export class HomeBudgetAddPeriodComponent {
  appearance = input('outline-grayscale');

  private store = inject(HomeBudgetStore);
  private dialogs = inject(TuiDialogService);
  private document = inject(DOCUMENT);
  private environmentInjector = inject(EnvironmentInjector);

  open(): void {
    const data: HomeBudgetAddPeriodDialogData = {
      initialRange: suggestNextPeriodRange(this.store.periods(), TuiDay.currentLocal()),
    };
    this.dialogs.open<void>(ADD_PERIOD_DIALOG, { label: 'Nowy okres wydatkowy', size: 's', data }).subscribe({
      next: () => {
        this.focusHeadingIfLost();
      },
    });
  }

  private focusHeadingIfLost(): void {
    afterNextRender(
      () => {
        const active = this.document.activeElement;
        if (!active || active === this.document.body) {
          this.document.getElementById(HOME_BUDGET_PERIOD_HEADING_ID)?.focus();
        }
      },
      { injector: this.environmentInjector },
    );
  }
}
