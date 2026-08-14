import { Component, inject, input, OnInit, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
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
    amount: new FormControl(0),
    name: new FormControl(''),
  });

  private expenserService = inject(ExpenserService);

  ngOnInit(): void {
    this.editForm = new FormGroup({
      amount: new FormControl(this.expense().value),
      name: new FormControl(this.expense().name ?? ''),
    });
  }

  submit(): void {
    this.expenserService
      .editItem({
        id: this.expense().id,
        amount: this.editForm.value.amount!,
        name: this.editForm.value.name!,
      })
      .subscribe(() => {
        this.confirmed.emit();
      });
  }

  cancel(): void {
    this.cancelled.emit();
  }
}
