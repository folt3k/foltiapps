import { Component, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TuiBooleanHandler, TuiDay, TuiDayRange } from '@taiga-ui/cdk';
import { TuiButton, TuiDialogContext } from '@taiga-ui/core';
import { TuiInputDateRange } from '@taiga-ui/kit';
import { injectContext } from '@taiga-ui/polymorpheus';
import { HomeBudgetService } from '../home-budget.service';
import { HomeBudgetStore } from '../home-budget.store';
import { toTuiDay } from '../home-budget.models';

export interface HomeBudgetAddPeriodDialogData {
  initialRange: TuiDayRange | null;
}

@Component({
  selector: 'fa-home-budget-add-period-dialog',
  imports: [ReactiveFormsModule, TuiButton, TuiInputDateRange],
  templateUrl: './add-period-dialog.component.html',
})
export class HomeBudgetAddPeriodDialogComponent {
  private context = injectContext<TuiDialogContext<void, HomeBudgetAddPeriodDialogData>>();
  private service = inject(HomeBudgetService);
  private store = inject(HomeBudgetStore);

  form = new FormGroup({
    range: new FormControl<TuiDayRange | null>(this.context.data.initialRange, Validators.required),
  });
  saving = signal(false);
  error = signal<string | null>(null);

  disabledItemHandler = computed<TuiBooleanHandler<TuiDay>>(() => {
    const ranges = this.store
      .periods()
      .map((e) => new TuiDayRange(toTuiDay(e.startDate), toTuiDay(e.endDate)));
    return (day) => ranges.some((e) => e.from.daySameOrBefore(day) && day.daySameOrBefore(e.to));
  });

  submit(): void {
    const range = this.form.controls.range.value;
    if (this.form.invalid || !range || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.service.addPeriod(range).subscribe({
      next: () => {
        this.saving.set(false);
        this.context.completeWith();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.error.set(
          error instanceof HttpErrorResponse && error.status === 409
            ? 'Wybrany zakres nakłada się na istniejący okres.'
            : 'Nie udało się utworzyć okresu.',
        );
      },
    });
  }

  cancel(): void {
    this.context.$implicit.complete();
  }
}
