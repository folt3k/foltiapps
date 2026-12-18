import { Component, DOCUMENT, EnvironmentInjector, inject, input } from '@angular/core';
import { TuiDay } from '@taiga-ui/cdk';
import { TuiButton, TuiDialogService } from '@taiga-ui/core';
import { PolymorpheusComponent } from '@taiga-ui/polymorpheus';
import { HomeBudgetStore } from '../home-budget.store';
import { suggestNextPeriodRange } from '../home-budget.utils';
import { focusHeadingIfLost } from '../home-budget.utils';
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
  buttonId = input<string | null>(null);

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
        focusHeadingIfLost(this.document, this.environmentInjector);
      },
    });
  }
}
