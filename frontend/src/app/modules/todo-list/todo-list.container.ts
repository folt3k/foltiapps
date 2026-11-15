import { Component, inject, OnInit } from '@angular/core';
import { CdkDropListGroup } from '@angular/cdk/drag-drop';
import { CdkScrollable } from '@angular/cdk/scrolling';
import { TuiLoader } from '@taiga-ui/core';
import { TodoListService } from './todo-list.service';
import { TodoListStore } from './todo-list.store';
import { TodoListSectionComponent } from './section/section.component';
import { TodoListAddSectionComponent } from './add-section/add-section.component';

@Component({
  selector: 'fa-todo-list',
  imports: [
    TuiLoader,
    CdkDropListGroup,
    CdkScrollable,
    TodoListSectionComponent,
    TodoListAddSectionComponent,
  ],
  templateUrl: './todo-list.container.html',
})
export class TodoListContainer implements OnInit {
  private service = inject(TodoListService);
  public store = inject(TodoListStore);

  ngOnInit(): void {
    this.service.loadBoard().subscribe(() => {
      this.store.setInitialized();
    });
  }
}
