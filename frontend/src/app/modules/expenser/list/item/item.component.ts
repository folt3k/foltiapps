import { Component, inject, input, signal } from '@angular/core';
import { Expense } from '../../expenser.models';
import { DecimalPipe } from '@angular/common';
import { FormBuilder, FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import {
  TuiAppearance,
  TuiButton,
  TuiDataList,
  TuiDropdown,
  TuiIcon,
  TuiInput,
  TuiTextfield,
} from '@taiga-ui/core';
import { TuiInputNumber } from '@taiga-ui/kit';
import { form, FormField } from '@angular/forms/signals';

interface EditForm {
  amount: number;
  name: string;
}

@Component({
  selector: 'fa-expenser-list-item',
  imports: [
    DecimalPipe,
    ReactiveFormsModule,
    TuiButton,
    TuiDropdown,
    TuiDataList,
    TuiIcon,
    TuiTextfield,
    TuiInput,
    TuiInputNumber,
    FormField,
    FormsModule,
  ],
  templateUrl: './item.component.html',
})
export class ExpenserListItemComponent {
  expense = input.required<Expense>();
  index = input.required<number>();

  editing = signal(false);
  isEditMenuOpen = signal(false);

  editForm = new FormGroup({
    amount: new FormControl(0),
    name: new FormControl(''),
  });

  onSubmitEditForm(): void {
    console.log(this.editForm.value);
  }

  startEdit(): void {
    this.editForm.setValue({
      name: this.expense().name ?? '',
      amount: this.expense().amount,
    });
    this.editing.set(true);
  }

  confirm(): void {
    this.editing.set(false);
  }

  cancelEdit(): void {
    this.editing.set(false);
  }
}
