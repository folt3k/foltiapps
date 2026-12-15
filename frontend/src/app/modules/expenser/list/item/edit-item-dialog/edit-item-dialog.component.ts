import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TuiAutoFocus } from '@taiga-ui/cdk';
import { TuiButton, TuiDialogContext, TuiInput, TuiTextfield } from '@taiga-ui/core';
import { TuiInputNumber } from '@taiga-ui/kit';
import { injectContext } from '@taiga-ui/polymorpheus';
import { ExpenserService } from '../../../expenser.service';
import { UiExpenserItem } from '../../../expenser.store';
import { CapitalizeInputMaskDirective } from '../../../../../shared/directives/capitalize-input-mask/capitalize-input-mask.directive';

export interface ExpenserEditItemDialogData {
  expense: UiExpenserItem;
}

@Component({
  selector: 'fa-expenser-edit-item-dialog',
  imports: [
    ReactiveFormsModule,
    TuiAutoFocus,
    TuiTextfield,
    TuiInputNumber,
    TuiButton,
    TuiInput,
    CapitalizeInputMaskDirective,
  ],
  templateUrl: './edit-item-dialog.component.html',
})
export class ExpenserEditItemDialogComponent {
  private context = injectContext<TuiDialogContext<void, ExpenserEditItemDialogData>>();
  private service = inject(ExpenserService);

  expense = this.context.data.expense;

  saving = signal(false);
  error = signal<string | null>(null);

  form = new FormGroup({
    name: new FormControl(this.expense.name ?? '', { nonNullable: true, validators: [Validators.required] }),
    value: new FormControl<number | null>(this.expense.value, [Validators.required]),
  });

  submit(): void {
    const name = this.form.value.name?.trim();
    const value = this.form.value.value;

    if (this.form.invalid || !name || value === null || value === undefined || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.service.editItem(this.expense.id, { name, value }).subscribe({
      next: () => {
        this.saving.set(false);
        this.context.completeWith();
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
    this.service.removeItem(this.expense);
    this.context.completeWith();
  }

  cancel(): void {
    this.context.$implicit.complete();
  }
}
