import { Component, ElementRef, inject, output, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TuiButton, TuiInput, TuiTextfield } from '@taiga-ui/core';
import { TuiAutoFocus } from '@taiga-ui/cdk';
import { TuiInputNumber } from '@taiga-ui/kit';
import { ExpenserService } from '../../expenser.service';
import { CapitalizeInputMaskDirective } from '../../../../shared/directives/capitalize-input-mask/capitalize-input-mask.directive';

@Component({
  selector: 'fa-expenser-list-add-item',
  imports: [
    ReactiveFormsModule,
    TuiAutoFocus,
    TuiTextfield,
    TuiInputNumber,
    TuiButton,
    TuiInput,
    CapitalizeInputMaskDirective,
  ],
  templateUrl: './add-item.component.html',
})
export class ExpenserListAddItemComponent {
  nameInputEl = viewChild<ElementRef<HTMLInputElement>>('nameInputEl');
  cancelled = output<void>();

  addForm = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    value: new FormControl<number | null>(null, [Validators.required]),
  });

  private expenserService = inject(ExpenserService);

  submit(): void {
    if (this.addForm.invalid) {
      this.addForm.markAllAsTouched();
      return;
    }

    this.expenserService
      .addItem({
        name: this.addForm.value.name!,
        value: this.addForm.value.value!,
      })
      .subscribe();
    this.addForm.reset();
    this.nameInputEl()?.nativeElement.focus();
  }

  cancel(): void {
    this.cancelled.emit();
  }
}
