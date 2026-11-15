import { computed, Service, signal } from '@angular/core';
import { TodoBoardDto, TodoSection, TodoTask } from '@api';

export interface UiTodoTask extends TodoTask {
  loading?: boolean;
}

export interface TodoSectionView {
  section: TodoSection;
  tasks: UiTodoTask[];
}

function byPosition<T extends { position: number; id: number }>(a: T, b: T): number {
  return a.position - b.position || a.id - b.id;
}

@Service()
export class TodoListStore {
  private _sections = signal<TodoSection[]>([]);
  private _tasks = signal<UiTodoTask[]>([]);
  private _initialized = signal(false);

  initialized = this._initialized.asReadonly();
  board = computed<TodoSectionView[]>(() => {
    const tasks = this._tasks();
    return this._sections().map((section) => ({
      section,
      tasks: tasks.filter((e) => e.sectionId === section.id && !e.done).sort(byPosition),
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

  addTask(task: UiTodoTask): void {
    this._tasks.update((curr) => [...curr, task]);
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
        curr.filter((e) => e.sectionId === id && !e.done && e.id !== taskId).sort(byPosition);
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
}
