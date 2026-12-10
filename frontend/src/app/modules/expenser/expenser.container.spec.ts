import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTaiga } from '@taiga-ui/core';
import { Subject } from 'rxjs';
import { ExpenserContainer } from './expenser.container';
import { ExpenserService } from './expenser.service';
import { ExpenserStore } from './expenser.store';

describe('ExpenserContainer', () => {
  let fixture: ComponentFixture<ExpenserContainer>;
  let el: HTMLElement;
  let store: ExpenserStore;
  let budget: Subject<number>;
  let items: Subject<unknown[]>;

  beforeEach(async () => {
    budget = new Subject<number>();
    items = new Subject<unknown[]>();
    const service = {
      findBudget: vi.fn(() => budget),
      findItems: vi.fn(() => items),
    };
    await TestBed.configureTestingModule({
      imports: [ExpenserContainer],
      providers: [provideTaiga(), { provide: ExpenserService, useValue: service }],
    }).compileComponents();

    store = TestBed.inject(ExpenserStore);
    fixture = TestBed.createComponent(ExpenserContainer);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('shows the skeleton until budget and items are loaded', async () => {
    expect(store.initialized()).toBe(false);
    expect(el.querySelector('fa-expenser-skeleton')).not.toBeNull();
    expect(el.querySelector('fa-expenser-skeleton [role="status"]')).not.toBeNull();
    expect(el.querySelector('fa-expenser-budget')).toBeNull();
    expect(el.querySelector('fa-expenser-list')).toBeNull();

    budget.next(100);
    budget.complete();
    await fixture.whenStable();

    expect(el.querySelector('fa-expenser-skeleton')).not.toBeNull();
  });

  it('replaces the skeleton with the content after loading', async () => {
    budget.next(100);
    budget.complete();
    items.next([]);
    items.complete();
    await fixture.whenStable();

    expect(store.initialized()).toBe(true);
    expect(el.querySelector('fa-expenser-skeleton')).toBeNull();
    expect(el.querySelector('fa-expenser-budget')).not.toBeNull();
    expect(el.querySelector('fa-expenser-list')).not.toBeNull();
  });
});
