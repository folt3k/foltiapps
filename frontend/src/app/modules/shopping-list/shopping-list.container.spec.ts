import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTaiga } from '@taiga-ui/core';
import { Subject } from 'rxjs';
import { ShoppingListContainer } from './shopping-list.container';
import { ShoppingListService } from './shopping-list.service';
import { ShoppingListStore } from './shopping-list.store';

describe('ShoppingListContainer', () => {
  let fixture: ComponentFixture<ShoppingListContainer>;
  let el: HTMLElement;
  let store: ShoppingListStore;
  let responses: Subject<unknown[]>[];

  beforeEach(async () => {
    responses = [];
    const service = {
      findItems: vi.fn(() => {
        const response = new Subject<unknown[]>();
        responses.push(response);
        return response;
      }),
    };
    await TestBed.configureTestingModule({
      imports: [ShoppingListContainer],
      providers: [provideTaiga(), { provide: ShoppingListService, useValue: service }],
    }).compileComponents();

    store = TestBed.inject(ShoppingListStore);
    fixture = TestBed.createComponent(ShoppingListContainer);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('shows the skeleton instead of the loader until items are loaded', () => {
    expect(store.initialized()).toBe(false);
    expect(el.querySelector('fa-shopping-list-skeleton')).not.toBeNull();
    expect(el.querySelector('[role="status"]')).not.toBeNull();
    expect(el.querySelector('tui-loader')).toBeNull();
    expect(el.querySelector('fa-shopping-list-list')).toBeNull();
  });

  it('replaces the skeleton with the list after loading', async () => {
    responses[0].next([]);
    await fixture.whenStable();

    expect(store.initialized()).toBe(true);
    expect(el.querySelector('fa-shopping-list-skeleton')).toBeNull();
    expect(el.querySelector('fa-shopping-list-list')).not.toBeNull();
  });

  it('keeps the pull to refresh loader while refreshing', async () => {
    responses[0].next([]);
    await fixture.whenStable();

    fixture.componentInstance.refresh();
    await fixture.whenStable();

    expect(el.querySelector('tui-loader')).not.toBeNull();
    expect(el.querySelector('fa-shopping-list-skeleton')).toBeNull();

    responses[1].complete();
    await fixture.whenStable();

    expect(fixture.componentInstance.refreshing()).toBe(false);
  });
});
