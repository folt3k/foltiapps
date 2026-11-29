import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TuiAutoFocus } from '@taiga-ui/cdk';
import { TuiButton, TuiDialogContext, TuiInput, TuiTextfield } from '@taiga-ui/core';
import { injectContext } from '@taiga-ui/polymorpheus';
import { filter, switchMap, tap } from 'rxjs';
import { TodoListService } from '../../todo-list.service';
import { UiTodoTask } from '../../todo-list.store';
import { ConfirmService } from '../../../../shared/services/confirm.service';

export interface TodoListEditTaskDialogData {
  task: UiTodoTask;
}

@Component({
  selector: 'fa-todo-list-edit-task-dialog',
  imports: [ReactiveFormsModule, TuiAutoFocus, TuiTextfield, TuiButton, TuiInput],
  templateUrl: './edit-task-dialog.component.html',
})
export class TodoListEditTaskDialogComponent {
  private context = injectContext<TuiDialogContext<void, TodoListEditTaskDialogData>>();
  private service = inject(TodoListService);
  private confirm = inject(ConfirmService);

  task = this.context.data.task;

  saving = signal(false);
  error = signal<string | null>(null);

  form = new FormGroup({
    name: new FormControl(this.task.name, { nonNullable: true, validators: [Validators.required] }),
  });

  submit(): void {
    const name = this.form.value.name?.trim();

    if (this.form.invalid || !name || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.service.editTask(this.task.id, { name }).subscribe({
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
      .confirmRemove(`Usunąć zadanie „${this.task.name}”?`)
      .pipe(
        filter(Boolean),
        tap(() => {
          this.saving.set(true);
          this.error.set(null);
        }),
        switchMap(() => this.service.removeTask(this.task.id)),
      )
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.context.completeWith();
        },
        error: () => {
          this.saving.set(false);
          this.error.set('Nie udało się usunąć zadania.');
        },
      });
  }

  cancel(): void {
    this.context.$implicit.complete();
  }
}
