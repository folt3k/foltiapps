import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TuiAutoFocus } from '@taiga-ui/cdk';
import { TuiButton, TuiDialogContext, TuiInput, TuiTextfield } from '@taiga-ui/core';
import { injectContext } from '@taiga-ui/polymorpheus';
import { ShoppingListService } from '../../../shopping-list.service';
import { UiShoppingListItem } from '../../../shopping-list.store';
import { CapitalizeInputMaskDirective } from '../../../../../shared/directives/capitalize-input-mask/capitalize-input-mask.directive';

export interface ShoppingListEditItemDialogData {
  item: UiShoppingListItem;
}

@Component({
  selector: 'fa-shopping-list-edit-item-dialog',
  imports: [
    ReactiveFormsModule,
    TuiAutoFocus,
    TuiTextfield,
    TuiButton,
    TuiInput,
    CapitalizeInputMaskDirective,
  ],
  templateUrl: './edit-item-dialog.component.html',
})
export class ShoppingListEditItemDialogComponent {
  private context = injectContext<TuiDialogContext<void, ShoppingListEditItemDialogData>>();
  private service = inject(ShoppingListService);

  item = this.context.data.item;

  saving = signal(false);
  error = signal<string | null>(null);

  form = new FormGroup({
    name: new FormControl(this.item.name, { nonNullable: true, validators: [Validators.required] }),
  });

  submit(): void {
    const name = this.form.value.name?.trim();

    if (this.form.invalid || !name || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.service.editItem(this.item.id, { name }).subscribe({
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
    this.service.removeItem(this.item);
    this.context.completeWith();
  }

  cancel(): void {
    this.context.$implicit.complete();
  }
}
