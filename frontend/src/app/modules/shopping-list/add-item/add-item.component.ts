import { Component, ElementRef, inject, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TuiButton, TuiInput, TuiTextfield } from '@taiga-ui/core';
import { ShoppingListService } from '../shopping-list.service';
import { CapitalizeInputMaskDirective } from '../../../shared/directives/capitalize-input-mask/capitalize-input-mask.directive';

@Component({
  selector: 'fa-shopping-list-add-item',
  imports: [ReactiveFormsModule, TuiTextfield, TuiButton, TuiInput, CapitalizeInputMaskDirective],
  templateUrl: './add-item.component.html',
})
export class ShoppingListAddItemComponent {
  nameInputEl = viewChild<ElementRef<HTMLInputElement>>('nameInputEl');

  addForm = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  private shoppingListService = inject(ShoppingListService);

  submit(): void {
    const name = this.addForm.value.name?.trim();

    if (!name) {
      return;
    }

    this.shoppingListService.addItem({ name }).subscribe();
    this.addForm.reset();
    this.nameInputEl()?.nativeElement.focus();
  }
}
