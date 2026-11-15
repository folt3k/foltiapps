import { Component, inject, input, OnInit, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TuiButton, TuiInput, TuiTextfield } from '@taiga-ui/core';
import { TodoListService } from '../../todo-list.service';
import { UiTodoTask } from '../../todo-list.store';

@Component({
  selector: 'fa-todo-list-edit-task',
  imports: [ReactiveFormsModule, TuiTextfield, TuiButton, TuiInput],
  templateUrl: './edit-task.component.html',
  host: {
    class: 'flex-1',
  },
})
export class TodoListEditTaskComponent implements OnInit {
  confirmed = output<void>();
  cancelled = output<void>();

  task = input.required<UiTodoTask>();

  editForm = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  private service = inject(TodoListService);

  ngOnInit(): void {
    this.editForm.setValue({ name: this.task().name });
  }

  submit(): void {
    const name = this.editForm.value.name?.trim();

    if (!name) {
      return;
    }

    this.service.editTask(this.task().id, { name }).subscribe(() => {
      this.confirmed.emit();
    });
  }

  cancel(): void {
    this.cancelled.emit();
  }
}
