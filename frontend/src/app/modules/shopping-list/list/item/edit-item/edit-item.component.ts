import { Component, inject, input, OnInit, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TuiButton, TuiInput, TuiTextfield } from '@taiga-ui/core';
import { ShoppingListService } from '../../../shopping-list.service';
import { UiShoppingListItem } from '../../../shopping-list.store';

@Component({
  selector: 'fa-shopping-list-edit-item',
  imports: [ReactiveFormsModule, TuiTextfield, TuiButton, TuiInput],
  templateUrl: './edit-item.component.html',
  host: {
    class: 'flex-1',
  },
})
export class ShoppingListEditItemComponent implements OnInit {
  confirmed = output<void>();
  cancelled = output<void>();

  item = input.required<UiShoppingListItem>();

  editForm = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  private shoppingListService = inject(ShoppingListService);

  ngOnInit(): void {
    this.editForm.setValue({ name: this.item().name });
  }

  submit(): void {
    const name = this.editForm.value.name?.trim();

    if (!name) {
      return;
    }

    this.shoppingListService.editItem(this.item().id, { name }).subscribe(() => {
      this.confirmed.emit();
    });
  }

  cancel(): void {
    this.cancelled.emit();
  }
}
