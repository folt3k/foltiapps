import { Component, input, OnInit, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { TuiButton, TuiInput, TuiTextfield } from '@taiga-ui/core';
import { TuiInputNumber } from '@taiga-ui/kit';
import { Expense } from '../../../expenser.models';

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

  expense = input.required<Expense>();

  editForm = new FormGroup({
    amount: new FormControl(0),
    name: new FormControl(''),
  });

  ngOnInit(): void {
    this.editForm = new FormGroup({
      amount: new FormControl(this.expense().amount),
      name: new FormControl(this.expense().name ?? ''),
    });
  }

  onSubmitEditForm(): void {
    console.log(this.editForm.value);
  }

  confirm(): void {
    this.confirmed.emit();
  }

  cancel(): void {
    this.cancelled.emit();
  }
}
