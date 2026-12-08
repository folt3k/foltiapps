import { Component, computed, inject, input } from '@angular/core';
import { CdkDragDrop, CdkDropList } from '@angular/cdk/drag-drop';
import { TuiDialogService } from '@taiga-ui/core';
import { PolymorpheusComponent } from '@taiga-ui/polymorpheus';
import { TodoListService } from '../todo-list.service';
import { TodoSectionView } from '../todo-list.store';
import { TodoListTaskComponent } from '../task/task.component';
import { TodoListAddTaskComponent } from '../add-task/add-task.component';
import {
  TodoListEditSectionDialogComponent,
  TodoListEditSectionDialogData,
} from './edit-section-dialog/edit-section-dialog.component';

const EDIT_SECTION_DIALOG = new PolymorpheusComponent(TodoListEditSectionDialogComponent);

const SECTION_TONES = [
  { header: 'bg-pastel-amber', ink: 'text-ink-amber' },
  { header: 'bg-pastel-mint', ink: 'text-ink-mint' },
  { header: 'bg-pastel-sky', ink: 'text-ink-sky' },
  { header: 'bg-pastel-rose', ink: 'text-ink-rose' },
  { header: 'bg-pastel-lavender', ink: 'text-ink-lavender' },
  { header: 'bg-pastel-peach', ink: 'text-ink-peach' },
];

@Component({
  selector: 'fa-todo-list-section',
  imports: [CdkDropList, TodoListTaskComponent, TodoListAddTaskComponent],
  templateUrl: './section.component.html',
  styleUrl: './section.component.css',
  host: {
    class: 'card flex min-w-0 flex-col p-4',
  },
})
export class TodoListSectionComponent {
  data = input.required<TodoSectionView>();
  index = input(0);

  titleId = computed(() => `todo-section-${this.data().section.id}-title`);

  tone = computed(() => SECTION_TONES[this.index() % SECTION_TONES.length]);

  private service = inject(TodoListService);
  private dialogs = inject(TuiDialogService);

  drop(event: CdkDragDrop<number, number, number>): void {
    if (event.previousContainer === event.container && event.previousIndex === event.currentIndex) {
      return;
    }
    this.service.moveTask(event.item.data, event.container.data, event.currentIndex).subscribe();
  }

  open(): void {
    const data: TodoListEditSectionDialogData = { section: this.data().section };
    this.dialogs.open<void>(EDIT_SECTION_DIALOG, { label: 'Edycja sekcji', size: 's', data }).subscribe();
  }
}
