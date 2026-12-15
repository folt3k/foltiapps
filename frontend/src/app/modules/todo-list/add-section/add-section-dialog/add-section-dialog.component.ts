import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TuiAutoFocus } from '@taiga-ui/cdk';
import { TuiButton, TuiDialogContext, TuiInput, TuiTextfield } from '@taiga-ui/core';
import { injectContext } from '@taiga-ui/polymorpheus';
import { TodoListService } from '../../todo-list.service';
import { CapitalizeInputMaskDirective } from '../../../../shared/directives/capitalize-input-mask/capitalize-input-mask.directive';

@Component({
  selector: 'fa-todo-list-add-section-dialog',
  imports: [
    ReactiveFormsModule,
    TuiAutoFocus,
    TuiTextfield,
    TuiButton,
    TuiInput,
    CapitalizeInputMaskDirective,
  ],
  templateUrl: './add-section-dialog.component.html',
})
export class TodoListAddSectionDialogComponent {
  private context = injectContext<TuiDialogContext<void>>();
  private service = inject(TodoListService);

  saving = signal(false);
  error = signal<string | null>(null);

  form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  submit(): void {
    const name = this.form.value.name?.trim();

    if (this.form.invalid || !name || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.service.addSection({ name }).subscribe({
      next: () => {
        this.saving.set(false);
        this.context.completeWith();
      },
      error: () => {
        this.saving.set(false);
        this.error.set('Nie udało się dodać sekcji.');
      },
    });
  }

  cancel(): void {
    this.context.$implicit.complete();
  }
}
