import { Component, computed, inject, input, signal } from '@angular/core';
import { CdkDragDrop, CdkDropList } from '@angular/cdk/drag-drop';
import { filter, switchMap } from 'rxjs';
import { TuiButton, TuiDataList, TuiDialogService, TuiDropdown } from '@taiga-ui/core';
import { TUI_CONFIRM, TuiConfirmData } from '@taiga-ui/kit';
import { TodoListService } from '../todo-list.service';
import { TodoSectionView } from '../todo-list.store';
import { TodoListTaskComponent } from '../task/task.component';
import { TodoListAddTaskComponent } from '../add-task/add-task.component';
import { TodoListEditSectionComponent } from './edit-section/edit-section.component';

@Component({
  selector: 'fa-todo-list-section',
  imports: [
    CdkDropList,
    TuiButton,
    TuiDropdown,
    TuiDataList,
    TodoListTaskComponent,
    TodoListAddTaskComponent,
    TodoListEditSectionComponent,
  ],
  templateUrl: './section.component.html',
  styleUrl: './section.component.css',
  host: {
    class: 'block w-[85vw] max-w-sm shrink-0 snap-start',
  },
})
export class TodoListSectionComponent {
  data = input.required<TodoSectionView>();

  editing = signal(false);
  isMenuOpen = signal(false);

  titleId = computed(() => `todo-section-${this.data().section.id}-title`);

  private service = inject(TodoListService);
  private dialogs = inject(TuiDialogService);

  drop(event: CdkDragDrop<number, number, number>): void {
    if (event.previousContainer === event.container && event.previousIndex === event.currentIndex) {
      return;
    }
    this.service.moveTask(event.item.data, event.container.data, event.currentIndex).subscribe();
  }

  startEdit(): void {
    this.editing.set(true);
  }

  remove(): void {
    const { section } = this.data();

    const data: TuiConfirmData = {
      content: 'Tej operacji nie można cofnąć.',
      yes: 'Usuń',
      no: 'Anuluj',
    };
    this.dialogs
      .open<boolean>(TUI_CONFIRM, { label: `Usunąć sekcję?`, size: 's', data })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.removeSection(section.id)),
      )
      .subscribe();
  }
}
