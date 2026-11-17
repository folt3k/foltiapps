import {
  afterNextRender,
  Component,
  ElementRef,
  inject,
  Injector,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TuiButton, TuiInput, TuiNumberFormat, TuiTextfield } from '@taiga-ui/core';
import { TuiInputNumber } from '@taiga-ui/kit';
import { HomeBudgetCategory } from '@api';
import { HomeBudgetService } from '../../home-budget.service';
import {
  HOME_BUDGET_MAX_AMOUNT,
  HOME_BUDGET_MAX_NAME_LENGTH,
  HOME_BUDGET_MIN_AMOUNT,
} from '../../home-budget.models';

@Component({
  selector: 'fa-home-budget-add-item',
  imports: [ReactiveFormsModule, TuiTextfield, TuiInputNumber, TuiNumberFormat, TuiButton, TuiInput],
  templateUrl: './add-item.component.html',
})
export class HomeBudgetAddItemComponent {
  category = input.required<HomeBudgetCategory>();

  open = signal(false);
  saving = signal(false);
  nameInputEl = viewChild<ElementRef<HTMLInputElement>>('nameInputEl');
  addButtonEl = viewChild<ElementRef<HTMLButtonElement>>('addButtonEl');

  addForm = new FormGroup({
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
  private injector = inject(Injector);

  start(): void {
    this.open.set(true);
    this.focusInput();
  }

  submit(): void {
    const name = this.addForm.value.name?.trim();
    const amount = this.addForm.value.amount;

    if (this.addForm.invalid || !name || !amount) {
      this.addForm.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.service.addItem({ name, amount, category: this.category() }).subscribe({
      next: () => {
        this.saving.set(false);
        this.addForm.reset();
        this.focusInput();
      },
      error: () => {
        this.saving.set(false);
      },
    });
  }

  close(): void {
    this.addForm.reset();
    this.open.set(false);
    afterNextRender(
      () => {
        this.addButtonEl()?.nativeElement.focus();
      },
      { injector: this.injector },
    );
  }

  private focusInput(): void {
    setTimeout(() => {
      this.nameInputEl()?.nativeElement.focus();
    });
  }
}
