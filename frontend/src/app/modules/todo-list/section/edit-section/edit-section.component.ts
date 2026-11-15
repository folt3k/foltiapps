import { Component, inject, input, OnInit, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TuiButton, TuiInput, TuiTextfield } from '@taiga-ui/core';
import { TodoSection } from '@api';
import { TodoListService } from '../../todo-list.service';

@Component({
  selector: 'fa-todo-list-edit-section',
  imports: [ReactiveFormsModule, TuiTextfield, TuiButton, TuiInput],
  templateUrl: './edit-section.component.html',
  host: {
    class: 'flex-1',
  },
})
export class TodoListEditSectionComponent implements OnInit {
  confirmed = output<void>();
  cancelled = output<void>();

  section = input.required<TodoSection>();

  editForm = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  private service = inject(TodoListService);

  ngOnInit(): void {
    this.editForm.setValue({ name: this.section().name });
  }

  submit(): void {
    const name = this.editForm.value.name?.trim();

    if (!name) {
      return;
    }

    this.service.editSection(this.section().id, { name }).subscribe(() => {
      this.confirmed.emit();
    });
  }

  cancel(): void {
    this.cancelled.emit();
  }
}
