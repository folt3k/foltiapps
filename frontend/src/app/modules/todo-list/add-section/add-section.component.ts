import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TuiButton, TuiInput, TuiTextfield } from '@taiga-ui/core';
import { TodoListService } from '../todo-list.service';

@Component({
  selector: 'fa-todo-list-add-section',
  imports: [ReactiveFormsModule, TuiTextfield, TuiButton, TuiInput],
  templateUrl: './add-section.component.html',
  host: {
    class: 'block w-[85vw] max-w-sm shrink-0 snap-start',
  },
})
export class TodoListAddSectionComponent {
  open = signal(false);
  nameInputEl = viewChild<ElementRef<HTMLInputElement>>('nameInputEl');

  addForm = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  private service = inject(TodoListService);

  start(): void {
    this.open.set(true);
    setTimeout(() => {
      this.nameInputEl()?.nativeElement.focus();
    });
  }

  submit(): void {
    const name = this.addForm.value.name?.trim();

    if (!name) {
      return;
    }

    this.service.addSection({ name }).subscribe(() => {
      this.close();
    });
  }

  onBlur(): void {
    if (!this.addForm.value.name?.trim()) {
      this.close();
    }
  }

  close(): void {
    this.addForm.reset();
    this.open.set(false);
  }
}
