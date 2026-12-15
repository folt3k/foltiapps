import { computed, Service, signal } from '@angular/core';
import { TodoBoardDto, TodoSection, TodoTask } from '@api';

export interface UiTodoTask extends TodoTask {
  loading?: boolean;
}

export interface TodoSectionView {
  section: TodoSection;
  tasks: UiTodoTask[];
}

@Service()
export class TodoListStore {
  private _sections = signal<TodoSection[]>([]);
  private _tasks = signal<UiTodoTask[]>([]);
  private _initialized = signal(false);

  initialized = this._initialized.asReadonly();
  sections = this._sections.asReadonly();
  tasks = this._tasks.asReadonly();
  board = computed<TodoSectionView[]>(() => {
    const tasks = this._tasks();
    return this._sections().map((section) => ({
      section,
      tasks: tasks.filter((e) => e.sectionId === section.id && !e.done).sort((a, b) => this.byPosition(a, b)),
    }));
  });

  setInitialized(): void {
    this._initialized.set(true);
  }

  setBoard(board: TodoBoardDto): void {
    this._sections.set(board.sections);
    this._tasks.set(board.tasks);
  }

  addSection(section: TodoSection): void {
    this._sections.update((curr) => [...curr, section]);
  }

  editSection(sectionId: number, changes: Partial<TodoSection>): void {
    this._sections.update((curr) => curr.map((e) => (e.id === sectionId ? { ...e, ...changes } : e)));
  }

  removeSection(sectionId: number): void {
    this._sections.update((curr) => curr.filter((e) => e.id !== sectionId));
    this._tasks.update((curr) => curr.filter((e) => e.sectionId !== sectionId));
  }

  insertSection(section: TodoSection, tasks: UiTodoTask[], index: number): void {
    this._sections.update((curr) => {
      const next = curr.filter((e) => e.id !== section.id);
      next.splice(index < 0 ? next.length : Math.min(index, next.length), 0, section);
      return next;
    });
    const ids = new Set(tasks.map((e) => e.id));
    this._tasks.update((curr) => [...curr.filter((e) => !ids.has(e.id)), ...tasks]);
  }

  moveSection(sectionId: number, index: number): void {
    this._sections.update((curr) => {
      const section = curr.find((e) => e.id === sectionId);
      if (!section) {
        return curr;
      }
      const next = curr.filter((e) => e.id !== sectionId);
      next.splice(Math.max(0, Math.min(index, next.length)), 0, section);
      return next.map((e, i) => ({ ...e, position: i }));
    });
  }

  insertTask(task: UiTodoTask): void {
    this._tasks.update((curr) => [...curr.filter((e) => e.id !== task.id), task]);
  }

  addTask(task: UiTodoTask): void {
    this._tasks.update((curr) => [...curr, task]);
  }

  replaceTask(taskId: number, task: UiTodoTask): void {
    this._tasks.update((curr) => curr.map((e) => (e.id === taskId ? task : e)));
  }

  editTask(taskId: number, changes: Partial<UiTodoTask>): void {
    this._tasks.update((curr) => curr.map((e) => (e.id === taskId ? { ...e, ...changes } : e)));
  }

  removeTask(taskId: number): void {
    this._tasks.update((curr) => curr.filter((e) => e.id !== taskId));
  }

  restoreTask(task: UiTodoTask): void {
    this._tasks.update((curr) => [
      ...curr.filter((e) => e.id !== task.id),
      { ...task, done: false, loading: false },
    ]);
  }

  setTaskLoading(taskId: number, loading: boolean): void {
    this.editTask(taskId, { loading });
  }

  moveTask(taskId: number, sectionId: number, index: number): void {
    this._tasks.update((curr) => {
      const task = curr.find((e) => e.id === taskId);
      if (!task) {
        return curr;
      }

      const openTasksOf = (id: number) =>
        curr
          .filter((e) => e.sectionId === id && !e.done && e.id !== taskId)
          .sort((a, b) => this.byPosition(a, b));
      const updates = new Map<number, UiTodoTask>();

      const target = openTasksOf(sectionId);
      target.splice(Math.max(0, Math.min(index, target.length)), 0, { ...task, sectionId });
      target.forEach((e, i) => updates.set(e.id, { ...e, position: i }));

      if (task.sectionId !== sectionId) {
        openTasksOf(task.sectionId).forEach((e, i) => updates.set(e.id, { ...e, position: i }));
      }

      return curr.map((e) => updates.get(e.id) ?? e);
    });
  }

  private byPosition<T extends { position: number; id: number }>(a: T, b: T): number {
    return a.position - b.position || a.id - b.id;
  }
}
