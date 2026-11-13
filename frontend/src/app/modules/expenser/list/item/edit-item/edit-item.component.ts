import { Component, inject, input, OnInit, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TuiButton, TuiInput, TuiTextfield } from '@taiga-ui/core';
import { TuiInputNumber } from '@taiga-ui/kit';
import { ExpenserService } from '../../../expenser.service';
import { UiExpenserItem } from '../../../expenser.store';

@Component({
  selector: 'fa-expenser-list-edit-item',
  imports: [ReactiveFormsModule, TuiTextfield, TuiInputNumber, TuiButton, TuiInput],
  templateUrl: './edit-item.component.html',
  host: {
    class: 'flex-1',
  },
})
export class ExpenserListEditItemComponent implements OnInit {
  confirmed = output<void>();
  cancelled = output<void>();

  expense = input.required<UiExpenserItem>();

  editForm = new FormGroup({
    value: new FormControl<number | null>(null, [Validators.required]),
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  private expenserService = inject(ExpenserService);

  ngOnInit(): void {
    this.editForm.setValue({
      value: this.expense().value,
      name: this.expense().name ?? '',
    });
  }

  submit(): void {
    if (this.editForm.invalid) {
      this.editForm.markAllAsTouched();
      return;
    }

    this.expenserService
      .editItem(this.expense().id, {
        name: this.editForm.value.name!,
        value: this.editForm.value.value!,
      })
      .subscribe(() => {
        this.confirmed.emit();
      });
  }

  cancel(): void {
    this.cancelled.emit();
  }
}
