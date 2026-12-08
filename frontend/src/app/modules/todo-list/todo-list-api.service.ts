import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  MoveTodoSectionDto,
  MoveTodoTaskDto,
  TodoBoardDto,
  TodoSection,
  TodoTask,
  UpdateTodoTaskDoneStatusDto,
  UpsertTodoSectionDto,
  UpsertTodoTaskDto,
} from '@api';

@Service()
export class TodoListApiService {
  private http = inject(HttpClient);

  getBoard(): Observable<TodoBoardDto> {
    return this.http.get<TodoBoardDto>(`/todo-list/board`);
  }

  addSection(dto: UpsertTodoSectionDto): Observable<TodoSection> {
    return this.http.post<TodoSection>(`/todo-list/sections`, dto);
  }

  editSection(sectionId: number, dto: UpsertTodoSectionDto): Observable<TodoSection> {
    return this.http.put<TodoSection>(`/todo-list/sections/${sectionId}`, dto);
  }

  removeSection(sectionId: number): Observable<void> {
    return this.http.delete<void>(`/todo-list/sections/${sectionId}`);
  }

  moveSection(sectionId: number, dto: MoveTodoSectionDto): Observable<void> {
    return this.http.patch<void>(`/todo-list/sections/${sectionId}/move`, dto);
  }

  addTask(sectionId: number, dto: UpsertTodoTaskDto): Observable<TodoTask> {
    return this.http.post<TodoTask>(`/todo-list/sections/${sectionId}/tasks`, dto);
  }

  editTask(taskId: number, dto: UpsertTodoTaskDto): Observable<TodoTask> {
    return this.http.put<TodoTask>(`/todo-list/tasks/${taskId}`, dto);
  }

  updateTaskDoneStatus(taskId: number, dto: UpdateTodoTaskDoneStatusDto): Observable<void> {
    return this.http.patch<void>(`/todo-list/tasks/${taskId}/done`, dto);
  }

  moveTask(taskId: number, dto: MoveTodoTaskDto): Observable<void> {
    return this.http.patch<void>(`/todo-list/tasks/${taskId}/move`, dto);
  }

  removeTask(taskId: number): Observable<void> {
    return this.http.delete<void>(`/todo-list/tasks/${taskId}`);
  }
}
