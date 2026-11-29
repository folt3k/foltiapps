import { Component, computed, DestroyRef, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { CdkDrag, CdkDragPlaceholder, DragStartDelay } from '@angular/cdk/drag-drop';
import { Subscription, timer } from 'rxjs';
import { TuiCheckbox, TuiDialogService } from '@taiga-ui/core';
import { PolymorpheusComponent } from '@taiga-ui/polymorpheus';
import { UiTodoTask } from '../todo-list.store';
import { TodoListService } from '../todo-list.service';
import { CheckSoundService } from '../../../shared/services/check-sound.service';
import { ToastService } from '../../../shared/services/toast.service';
import {
  UndoToastComponent,
  UndoToastData,
} from '../../../shared/components/undo-toast/undo-toast.component';
import {
  TodoListEditTaskDialogComponent,
  TodoListEditTaskDialogData,
} from './edit-task-dialog/edit-task-dialog.component';

const COMPLETE_DELAY_MS = 200;
const UNDO_TOAST = new PolymorpheusComponent(UndoToastComponent);
const EDIT_TASK_DIALOG = new PolymorpheusComponent(TodoListEditTaskDialogComponent);

@Component({
  selector: 'fa-todo-list-task',
  imports: [FormsModule, CdkDrag, CdkDragPlaceholder, TuiCheckbox],
  templateUrl: './task.component.html',
})
export class TodoListTaskComponent {
  task = input.required<UiTodoTask>();

  readonly dragStartDelay: DragStartDelay = { touch: 250, mouse: 0 };

  pendingDone = signal(false);

  dragDisabled = computed(() => this.pendingDone() || !!this.task().loading);

  private service = inject(TodoListService);
  private sound = inject(CheckSoundService);
  private toast = inject(ToastService);
  private dialogs = inject(TuiDialogService);
  private destroyRef = inject(DestroyRef);
  private pendingComplete: Subscription | null = null;
  private dragged = false;

  toggleDone(): void {
    if (this.pendingComplete) {
      this.pendingComplete.unsubscribe();
      this.pendingComplete = null;
      this.pendingDone.set(false);
      return;
    }

    const task = this.task();
    this.pendingDone.set(true);
    this.sound.playCheck();
    this.pendingComplete = timer(COMPLETE_DELAY_MS)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.pendingComplete = null;
        this.service.completeTask(task).subscribe({
          next: () => this.showUndoToast(task),
          error: () => this.pendingDone.set(false),
        });
      });
  }

  onDragStarted(): void {
    this.dragged = true;
  }

  onDragEnded(): void {
    setTimeout(() => {
      this.dragged = false;
    });
  }

  open(): void {
    if (this.dragged) {
      return;
    }
    const data: TodoListEditTaskDialogData = { task: this.task() };
    this.dialogs.open<void>(EDIT_TASK_DIALOG, { label: 'Edycja zadania', size: 's', data }).subscribe();
  }

  private showUndoToast(task: UiTodoTask): void {
    const data: UndoToastData = {
      message: `Ukończono: ${task.name}`,
      undo: () => this.service.undoCompleteTask(task).subscribe(),
    };
    this.toast.open(UNDO_TOAST, { data });
  }
}
