import { inject, Service } from '@angular/core';
import { catchError, EMPTY, finalize, map, Observable, tap } from 'rxjs';
import { TodoBoardDto, TodoSection, TodoTask, UpsertTodoSectionDto, UpsertTodoTaskDto } from '@api';
import { TodoListApiService } from './todo-list-api.service';
import { TodoListStore, UiTodoTask } from './todo-list.store';
import { UndoRemoveService } from '../../shared/services/undo-remove.service';
import { nextTempId } from '../../shared/utils/temp-id';

@Service()
export class TodoListService {
  private apiService = inject(TodoListApiService);
  private store = inject(TodoListStore);
  private undoRemove = inject(UndoRemoveService);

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

  removeSection(section: TodoSection): void {
    const index = this.store.sections().findIndex((e) => e.id === section.id);
    const tasks = this.store.tasks().filter((e) => e.sectionId === section.id);
    this.undoRemove.schedule({
      message: `Usunięto sekcję: ${section.name}`,
      hide: () => this.store.removeSection(section.id),
      restore: () => this.store.insertSection(section, tasks, index),
      commit: () =>
        this.apiService.removeSection(section.id).pipe(tap(() => this.store.removeSection(section.id))),
    });
  }

  moveSection(sectionId: number, index: number): Observable<void> {
    this.store.moveSection(sectionId, index);
    return this.apiService
      .moveSection(sectionId, { index })
      .pipe(catchError(() => this.loadBoard().pipe(map(() => undefined))));
  }

  addTask(sectionId: number, dto: UpsertTodoTaskDto): Observable<TodoTask> {
    const tempId = nextTempId();
    const position = this.store
      .tasks()
      .filter((e) => e.sectionId === sectionId && !e.done)
      .reduce((max, e) => Math.max(max, e.position + 1), 0);
    this.store.addTask({ id: tempId, name: dto.name, sectionId, position, done: false, loading: true });
    return this.apiService.addTask(sectionId, dto).pipe(
      tap((task) => {
        this.store.replaceTask(tempId, task);
      }),
      catchError(() => EMPTY),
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

  removeTask(task: UiTodoTask): void {
    this.undoRemove.schedule({
      message: `Usunięto: ${task.name}`,
      hide: () => this.store.removeTask(task.id),
      restore: () => this.store.insertTask({ ...task, loading: false }),
      commit: () => this.apiService.removeTask(task.id).pipe(tap(() => this.store.removeTask(task.id))),
    });
  }
}
