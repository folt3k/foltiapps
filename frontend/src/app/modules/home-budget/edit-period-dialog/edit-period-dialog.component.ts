import { Component, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { filter, switchMap, tap } from 'rxjs';
import { TuiBooleanHandler, TuiDay, TuiDayRange } from '@taiga-ui/cdk';
import { TuiButton, TuiDialogContext, TuiDialogService } from '@taiga-ui/core';
import { TUI_CONFIRM, TuiConfirmData, TuiInputDateRange } from '@taiga-ui/kit';
import { injectContext } from '@taiga-ui/polymorpheus';
import { HomeBudgetPeriod } from '@api';
import { HomeBudgetService } from '../home-budget.service';
import { HomeBudgetStore } from '../home-budget.store';
import { HOME_BUDGET_PERIOD_OVERLAP_MESSAGE } from '../home-budget.const';
import { formatPeriodLabel, toTuiDay } from '../home-budget.utils';
import { isDayInRanges, toDayRanges } from '../home-budget.utils';

export interface HomeBudgetEditPeriodDialogData {
  period: HomeBudgetPeriod;
}

export type HomeBudgetEditPeriodDialogResult = 'saved' | 'removed';

@Component({
  selector: 'fa-home-budget-edit-period-dialog',
  imports: [ReactiveFormsModule, TuiButton, TuiInputDateRange],
  templateUrl: './edit-period-dialog.component.html',
})
export class HomeBudgetEditPeriodDialogComponent {
  private context =
    injectContext<TuiDialogContext<HomeBudgetEditPeriodDialogResult, HomeBudgetEditPeriodDialogData>>();
  private service = inject(HomeBudgetService);
  private store = inject(HomeBudgetStore);
  private dialogs = inject(TuiDialogService);

  private otherRanges = computed(() =>
    toDayRanges(this.store.periods().filter((e) => e.id !== this.context.data.period.id)),
  );

  private overlapValidator = (control: AbstractControl<TuiDayRange | null>): ValidationErrors | null => {
    const range = control.value;
    if (!range) {
      return null;
    }
    const overlaps = this.otherRanges().some(
      (e) => range.from.daySameOrBefore(e.to) && e.from.daySameOrBefore(range.to),
    );
    return overlaps ? { overlap: true } : null;
  };

  readonly overlapMessage = HOME_BUDGET_PERIOD_OVERLAP_MESSAGE;

  form = new FormGroup({
    range: new FormControl<TuiDayRange | null>(
      new TuiDayRange(
        toTuiDay(this.context.data.period.startDate),
        toTuiDay(this.context.data.period.endDate),
      ),
      [Validators.required, this.overlapValidator],
    ),
  });
  saving = signal(false);
  error = signal<string | null>(null);

  disabledItemHandler = computed<TuiBooleanHandler<TuiDay>>(() => {
    const ranges = this.otherRanges();
    return (day) => isDayInRanges(day, ranges);
  });

  submit(): void {
    const range = this.form.controls.range.value;
    if (this.form.invalid || !range || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.service.editPeriod(this.context.data.period.id, range).subscribe({
      next: () => {
        this.saving.set(false);
        this.context.completeWith('saved');
      },
      error: (error: unknown) => {
        this.saving.set(false);
        if (!(error instanceof HttpErrorResponse) || error.status !== 409) {
          this.error.set('Nie udało się zapisać zmian.');
          return;
        }
        this.error.set(
          typeof error.error?.message === 'string' ? error.error.message : HOME_BUDGET_PERIOD_OVERLAP_MESSAGE,
        );
      },
    });
  }

  remove(): void {
    if (this.saving()) {
      return;
    }
    const data: TuiConfirmData = {
      content: `Tej operacji nie można cofnąć. Okres ${formatPeriodLabel(this.context.data.period)} oraz wszystkie wydatki (${this.store.items().filter((e) => e.id > 0).length}) zostaną usunięte.`,
      yes: 'Usuń',
      no: 'Anuluj',
    };

    this.dialogs
      .open<boolean>(TUI_CONFIRM, { label: 'Usunąć okres?', size: 's', data })
      .pipe(
        filter(Boolean),
        tap(() => {
          this.saving.set(true);
          this.error.set(null);
        }),
        switchMap(() => this.service.removePeriod(this.context.data.period.id)),
      )
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.context.completeWith('removed');
        },
        error: (error: unknown) => {
          this.saving.set(false);
          this.handleRemoveError(error);
        },
      });
  }

  cancel(): void {
    this.context.$implicit.complete();
  }

  private handleRemoveError(error: unknown): void {
    if (error instanceof HttpErrorResponse && error.status === 404) {
      this.service.init().subscribe({ error: () => undefined });
      this.context.completeWith('removed');
      return;
    }
    this.error.set(
      error instanceof HttpErrorResponse && error.status === 409 && typeof error.error?.message === 'string'
        ? error.error.message
        : 'Nie udało się usunąć okresu.',
    );
  }
}
