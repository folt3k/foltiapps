import { Component, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TuiButton, TuiInput, TuiTextfield } from '@taiga-ui/core';
import { TodoListService } from '../todo-list.service';
import { CapitalizeInputMaskDirective } from '../../../shared/directives/capitalize-input-mask/capitalize-input-mask.directive';

@Component({
  selector: 'fa-todo-list-add-task',
  imports: [ReactiveFormsModule, TuiTextfield, TuiButton, TuiInput, CapitalizeInputMaskDirective],
  templateUrl: './add-task.component.html',
})
export class TodoListAddTaskComponent {
  sectionId = input.required<number>();

  open = signal(false);
  nameInputEl = viewChild<ElementRef<HTMLInputElement>>('nameInputEl');

  addForm = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  private service = inject(TodoListService);

  start(): void {
    this.open.set(true);
    this.focusInput();
  }

  submit(): void {
    const name = this.addForm.value.name?.trim();

    if (!name) {
      this.close();
      return;
    }

    this.service.addTask(this.sectionId(), { name }).subscribe();
    this.addForm.reset();
    this.focusInput();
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

  private focusInput(): void {
    setTimeout(() => {
      this.nameInputEl()?.nativeElement.focus();
    });
  }
}
