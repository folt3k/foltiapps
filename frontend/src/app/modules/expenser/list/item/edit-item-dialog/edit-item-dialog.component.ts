import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TuiAutoFocus } from '@taiga-ui/cdk';
import { TuiButton, TuiDialogContext, TuiInput, TuiTextfield } from '@taiga-ui/core';
import { TuiInputNumber } from '@taiga-ui/kit';
import { injectContext } from '@taiga-ui/polymorpheus';
import { filter, switchMap, tap } from 'rxjs';
import { ExpenserService } from '../../../expenser.service';
import { UiExpenserItem } from '../../../expenser.store';
import { ConfirmService } from '../../../../../shared/services/confirm.service';

export interface ExpenserEditItemDialogData {
  expense: UiExpenserItem;
}

@Component({
  selector: 'fa-expenser-edit-item-dialog',
  imports: [ReactiveFormsModule, TuiAutoFocus, TuiTextfield, TuiInputNumber, TuiButton, TuiInput],
  templateUrl: './edit-item-dialog.component.html',
})
export class ExpenserEditItemDialogComponent {
  private context = injectContext<TuiDialogContext<void, ExpenserEditItemDialogData>>();
  private service = inject(ExpenserService);
  private confirm = inject(ConfirmService);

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

    this.confirm
      .confirmRemove(`Usunąć wydatek „${this.expense.name}”?`)
      .pipe(
        filter(Boolean),
        tap(() => {
          this.saving.set(true);
          this.error.set(null);
        }),
        switchMap(() => this.service.removeItem(this.expense.id)),
      )
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.context.completeWith();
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
