import { Component, computed, DestroyRef, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { CdkDrag, CdkDragPlaceholder, DragStartDelay } from '@angular/cdk/drag-drop';
import { Subscription, timer } from 'rxjs';
import { TuiButton, TuiCheckbox, TuiDataList, TuiDropdown } from '@taiga-ui/core';
import { PolymorpheusComponent } from '@taiga-ui/polymorpheus';
import { UiTodoTask } from '../todo-list.store';
import { TodoListService } from '../todo-list.service';
import { CheckSoundService } from '../../../shared/services/check-sound.service';
import { ToastService } from '../../../shared/services/toast.service';
import { UndoToastComponent, UndoToastData } from '../../../shared/components/undo-toast/undo-toast.component';
import { TodoListEditTaskComponent } from './edit-task/edit-task.component';

const COMPLETE_DELAY_MS = 200;
const UNDO_TOAST = new PolymorpheusComponent(UndoToastComponent);

@Component({
  selector: 'fa-todo-list-task',
  imports: [
    FormsModule,
    CdkDrag,
    CdkDragPlaceholder,
    TuiButton,
    TuiCheckbox,
    TuiDropdown,
    TuiDataList,
    TodoListEditTaskComponent,
  ],
  templateUrl: './task.component.html',
})
export class TodoListTaskComponent {
  task = input.required<UiTodoTask>();

  readonly dragStartDelay: DragStartDelay = { touch: 250, mouse: 0 };

  editing = signal(false);
  isMenuOpen = signal(false);
  pendingDone = signal(false);

  dragDisabled = computed(() => this.editing() || this.pendingDone() || !!this.task().loading);

  private service = inject(TodoListService);
  private sound = inject(CheckSoundService);
  private toast = inject(ToastService);
  private destroyRef = inject(DestroyRef);
  private pendingComplete: Subscription | null = null;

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

  startEdit(): void {
    this.editing.set(true);
  }

  remove(): void {
    this.service.removeTask(this.task().id).subscribe();
  }

  private showUndoToast(task: UiTodoTask): void {
    const data: UndoToastData = {
      message: `Ukończono: ${task.name}`,
      undo: () => this.service.undoCompleteTask(task).subscribe(),
    };
    this.toast.open(UNDO_TOAST, { data });
  }
}
