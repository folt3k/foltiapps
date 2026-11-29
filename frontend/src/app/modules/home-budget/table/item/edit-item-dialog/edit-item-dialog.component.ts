import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TuiAutoFocus } from '@taiga-ui/cdk';
import { TuiButton, TuiDialogContext, TuiInput, TuiNumberFormat, TuiTextfield } from '@taiga-ui/core';
import { TuiInputNumber } from '@taiga-ui/kit';
import { injectContext } from '@taiga-ui/polymorpheus';
import { filter, switchMap, tap } from 'rxjs';
import { ConfirmService } from '../../../../../shared/services/confirm.service';
import { HomeBudgetService } from '../../../home-budget.service';
import { UiHomeBudgetItem } from '../../../home-budget.store';
import {
  HOME_BUDGET_MAX_AMOUNT,
  HOME_BUDGET_MAX_NAME_LENGTH,
  HOME_BUDGET_MIN_AMOUNT,
} from '../../../home-budget.models';

export interface HomeBudgetEditItemDialogData {
  item: UiHomeBudgetItem;
}

export type HomeBudgetEditItemDialogResult = 'saved' | 'removed';

@Component({
  selector: 'fa-home-budget-edit-item-dialog',
  imports: [
    ReactiveFormsModule,
    TuiAutoFocus,
    TuiTextfield,
    TuiInputNumber,
    TuiNumberFormat,
    TuiButton,
    TuiInput,
  ],
  templateUrl: './edit-item-dialog.component.html',
})
export class HomeBudgetEditItemDialogComponent {
  private context =
    injectContext<TuiDialogContext<HomeBudgetEditItemDialogResult, HomeBudgetEditItemDialogData>>();
  private service = inject(HomeBudgetService);
  private confirm = inject(ConfirmService);

  item = this.context.data.item;

  saving = signal(false);
  error = signal<string | null>(null);

  form = new FormGroup({
    name: new FormControl(this.item.name ?? '', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(HOME_BUDGET_MAX_NAME_LENGTH)],
    }),
    amount: new FormControl<number | null>(this.item.amount, [
      Validators.required,
      Validators.min(HOME_BUDGET_MIN_AMOUNT),
      Validators.max(HOME_BUDGET_MAX_AMOUNT),
    ]),
  });

  submit(): void {
    const name = this.form.value.name?.trim();
    const amount = this.form.value.amount;

    if (this.form.invalid || !name || !amount || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.service.editItem(this.item.id, { name, amount, category: this.item.category }).subscribe({
      next: () => {
        this.saving.set(false);
        this.context.completeWith('saved');
      },
      error: () => {
        this.saving.set(false);
        this.error.set('Nie udało się zapisać zmian.');
      },
    });
  }

  remove(): void {
    if (this.saving()) {
      return;
    }

    this.confirm
      .confirmRemove(`Usunąć wydatek „${this.item.name}”?`)
      .pipe(
        filter(Boolean),
        tap(() => {
          this.saving.set(true);
          this.error.set(null);
        }),
        switchMap(() => this.service.removeItem(this.item.id)),
      )
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.context.completeWith('removed');
        },
        error: () => {
          this.saving.set(false);
          this.error.set('Nie udało się usunąć wydatku.');
        },
      });
  }

  cancel(): void {
    this.context.$implicit.complete();
  }
}
