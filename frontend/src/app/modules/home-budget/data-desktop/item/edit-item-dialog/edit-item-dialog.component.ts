import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TuiAutoFocus } from '@taiga-ui/cdk';
import { TuiButton, TuiDialogContext, TuiInput, TuiNumberFormat, TuiTextfield } from '@taiga-ui/core';
import { TuiInputNumber } from '@taiga-ui/kit';
import { injectContext } from '@taiga-ui/polymorpheus';
import { HomeBudgetService } from '../../../home-budget.service';
import { UiHomeBudgetItem } from '../../../home-budget.store';
import {
  HOME_BUDGET_MAX_AMOUNT,
  HOME_BUDGET_MAX_NAME_LENGTH,
  HOME_BUDGET_MIN_AMOUNT,
} from '../../../home-budget.models';
import { CapitalizeInputMaskDirective } from '../../../../../shared/directives/capitalize-input-mask/capitalize-input-mask.directive';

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
    CapitalizeInputMaskDirective,
  ],
  templateUrl: './edit-item-dialog.component.html',
})
export class HomeBudgetEditItemDialogComponent {
  private context =
    injectContext<TuiDialogContext<HomeBudgetEditItemDialogResult, HomeBudgetEditItemDialogData>>();
  private service = inject(HomeBudgetService);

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
    this.service.removeItem(this.item);
    this.context.completeWith('removed');
  }

  cancel(): void {
    this.context.$implicit.complete();
  }
}
