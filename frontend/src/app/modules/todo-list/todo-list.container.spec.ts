import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTaiga } from '@taiga-ui/core';
import { Subject } from 'rxjs';
import { TodoListContainer } from './todo-list.container';
import { TodoListService } from './todo-list.service';
import { TodoListStore } from './todo-list.store';

describe('TodoListContainer', () => {
  let fixture: ComponentFixture<TodoListContainer>;
  let el: HTMLElement;
  let store: TodoListStore;
  let board: Subject<unknown>;

  beforeEach(async () => {
    board = new Subject<unknown>();
    const service = { loadBoard: vi.fn(() => board), moveSection: vi.fn() };
    await TestBed.configureTestingModule({
      imports: [TodoListContainer],
      providers: [provideTaiga(), { provide: TodoListService, useValue: service }],
    }).compileComponents();

    store = TestBed.inject(TodoListStore);
    fixture = TestBed.createComponent(TodoListContainer);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('shows the skeleton instead of the loader until the board is loaded', () => {
    expect(store.initialized()).toBe(false);
    expect(el.querySelector('fa-todo-list-skeleton')).not.toBeNull();
    expect(el.querySelector('[role="status"]')).not.toBeNull();
    expect(el.querySelector('tui-loader')).toBeNull();
    expect(el.querySelector('fa-todo-list-add-section')).toBeNull();
  });

  it('hides the skeleton after the board is loaded', async () => {
    board.next({});
    await fixture.whenStable();

    expect(store.initialized()).toBe(true);
    expect(el.querySelector('fa-todo-list-skeleton')).toBeNull();
    expect(el.querySelector('[role="status"]')).toBeNull();
  });
});
