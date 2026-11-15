import { inject, Service } from '@angular/core';
import { catchError, finalize, map, Observable, tap } from 'rxjs';
import { TodoBoardDto, TodoSection, TodoTask, UpsertTodoSectionDto, UpsertTodoTaskDto } from '@api';
import { TodoListApiService } from './todo-list-api.service';
import { TodoListStore, UiTodoTask } from './todo-list.store';

@Service()
export class TodoListService {
  private apiService = inject(TodoListApiService);
  private store = inject(TodoListStore);

  loadBoard(): Observable<TodoBoardDto> {
    return this.apiService.getBoard().pipe(
      tap((board) => {
        this.store.setBoard(board);
      }),
    );
  }

  addSection(dto: UpsertTodoSectionDto): Observable<TodoSection> {
    return this.apiService.addSection(dto).pipe(
      tap((section) => {
        this.store.addSection(section);
      }),
    );
  }

  editSection(sectionId: number, dto: UpsertTodoSectionDto): Observable<TodoSection> {
    return this.apiService.editSection(sectionId, dto).pipe(
      tap((section) => {
        this.store.editSection(sectionId, { name: section.name });
      }),
    );
  }

  removeSection(sectionId: number): Observable<void> {
    return this.apiService.removeSection(sectionId).pipe(
      tap(() => {
        this.store.removeSection(sectionId);
      }),
    );
  }

  addTask(sectionId: number, dto: UpsertTodoTaskDto): Observable<TodoTask> {
    return this.apiService.addTask(sectionId, dto).pipe(
      tap((task) => {
        this.store.addTask(task);
      }),
    );
  }

  editTask(taskId: number, dto: UpsertTodoTaskDto): Observable<TodoTask> {
    this.store.setTaskLoading(taskId, true);
    return this.apiService.editTask(taskId, dto).pipe(
      tap((task) => {
        this.store.editTask(taskId, { name: task.name });
      }),
      finalize(() => {
        this.store.setTaskLoading(taskId, false);
      }),
    );
  }

  completeTask(task: UiTodoTask): Observable<void> {
    this.store.setTaskLoading(task.id, true);
    return this.apiService.updateTaskDoneStatus(task.id, { isDone: true }).pipe(
      tap(() => {
        this.store.removeTask(task.id);
      }),
      finalize(() => {
        this.store.setTaskLoading(task.id, false);
      }),
    );
  }

  undoCompleteTask(task: UiTodoTask): Observable<void> {
    return this.apiService.updateTaskDoneStatus(task.id, { isDone: false }).pipe(
      tap(() => {
        this.store.restoreTask(task);
      }),
    );
  }

  moveTask(taskId: number, sectionId: number, index: number): Observable<void> {
    this.store.moveTask(taskId, sectionId, index);
    return this.apiService
      .moveTask(taskId, { sectionId, index })
      .pipe(catchError(() => this.loadBoard().pipe(map(() => undefined))));
  }

  removeTask(taskId: number): Observable<void> {
    return this.apiService.removeTask(taskId).pipe(
      tap(() => {
        this.store.removeTask(taskId);
      }),
    );
  }
}
