import { Component, inject, input, OnInit, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TuiButton, TuiInput, TuiNumberFormat, TuiTextfield } from '@taiga-ui/core';
import { TuiInputNumber } from '@taiga-ui/kit';
import { HomeBudgetService } from '../../../home-budget.service';
import { UiHomeBudgetItem } from '../../../home-budget.store';
import {
  HOME_BUDGET_MAX_AMOUNT,
  HOME_BUDGET_MAX_NAME_LENGTH,
  HOME_BUDGET_MIN_AMOUNT,
} from '../../../home-budget.models';

@Component({
  selector: 'fa-home-budget-edit-item',
  imports: [ReactiveFormsModule, TuiTextfield, TuiInputNumber, TuiNumberFormat, TuiButton, TuiInput],
  templateUrl: './edit-item.component.html',
  host: {
    class: 'block',
  },
})
export class HomeBudgetEditItemComponent implements OnInit {
  confirmed = output<void>();
  cancelled = output<void>();

  item = input.required<UiHomeBudgetItem>();

  editForm = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(HOME_BUDGET_MAX_NAME_LENGTH)],
    }),
    amount: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(HOME_BUDGET_MIN_AMOUNT),
      Validators.max(HOME_BUDGET_MAX_AMOUNT),
    ]),
  });

  private service = inject(HomeBudgetService);

  ngOnInit(): void {
    this.editForm.setValue({
      name: this.item().name ?? '',
      amount: this.item().amount,
    });
  }

  submit(): void {
    const name = this.editForm.value.name?.trim();
    const amount = this.editForm.value.amount;

    if (this.editForm.invalid || !name || !amount) {
      this.editForm.markAllAsTouched();
      return;
    }

    this.service.editItem(this.item().id, { name, amount, category: this.item().category }).subscribe(() => {
      this.confirmed.emit();
    });
  }

  cancel(): void {
    this.cancelled.emit();
  }
}
