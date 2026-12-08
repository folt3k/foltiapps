import { Component, inject, OnInit } from '@angular/core';
import { CdkDragDrop, CdkDropList, CdkDropListGroup } from '@angular/cdk/drag-drop';
import { TuiLoader } from '@taiga-ui/core';
import { TodoListService } from './todo-list.service';
import { TodoListStore } from './todo-list.store';
import { TodoListSectionComponent } from './section/section.component';
import { TodoListAddSectionComponent } from './add-section/add-section.component';

@Component({
  selector: 'fa-todo-list',
  imports: [TuiLoader, CdkDropList, CdkDropListGroup, TodoListSectionComponent, TodoListAddSectionComponent],
  templateUrl: './todo-list.container.html',
  styleUrl: './todo-list.container.css',
})
export class TodoListContainer implements OnInit {
  private service = inject(TodoListService);
  public store = inject(TodoListStore);

  ngOnInit(): void {
    this.service.loadBoard().subscribe(() => {
      this.store.setInitialized();
    });
  }

  dropSection(event: CdkDragDrop<unknown>): void {
    if (event.previousIndex === event.currentIndex) {
      return;
    }
    const view = this.store.board()[event.previousIndex];
    if (!view) {
      return;
    }
    this.service.moveSection(view.section.id, event.currentIndex).subscribe();
  }
}
