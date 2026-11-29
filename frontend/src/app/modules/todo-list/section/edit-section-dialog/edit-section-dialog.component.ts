import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TuiAutoFocus } from '@taiga-ui/cdk';
import { TuiButton, TuiDialogContext, TuiInput, TuiTextfield } from '@taiga-ui/core';
import { injectContext } from '@taiga-ui/polymorpheus';
import { filter, switchMap, tap } from 'rxjs';
import { TodoListService } from '../../todo-list.service';
import { TodoSection } from '@api';
import { ConfirmService } from '../../../../shared/services/confirm.service';

export interface TodoListEditSectionDialogData {
  section: TodoSection;
}

@Component({
  selector: 'fa-todo-list-edit-section-dialog',
  imports: [ReactiveFormsModule, TuiAutoFocus, TuiTextfield, TuiButton, TuiInput],
  templateUrl: './edit-section-dialog.component.html',
})
export class TodoListEditSectionDialogComponent {
  private context = injectContext<TuiDialogContext<void, TodoListEditSectionDialogData>>();
  private service = inject(TodoListService);
  private confirm = inject(ConfirmService);

  section = this.context.data.section;

  saving = signal(false);
  error = signal<string | null>(null);

  form = new FormGroup({
    name: new FormControl(this.section.name, { nonNullable: true, validators: [Validators.required] }),
  });

  submit(): void {
    const name = this.form.value.name?.trim();

    if (this.form.invalid || !name || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.service.editSection(this.section.id, { name }).subscribe({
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
      .confirmRemove(
        `Usunąć sekcję „${this.section.name}”?`,
        'Sekcja zostanie usunięta razem ze wszystkimi zadaniami. Tej operacji nie można cofnąć.',
      )
      .pipe(
        filter(Boolean),
        tap(() => {
          this.saving.set(true);
          this.error.set(null);
        }),
        switchMap(() => this.service.removeSection(this.section.id)),
      )
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.context.completeWith();
        },
        error: () => {
          this.saving.set(false);
          this.error.set('Nie udało się usunąć sekcji.');
        },
      });
  }

  cancel(): void {
    this.context.$implicit.complete();
  }
}
