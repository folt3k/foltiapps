import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HomeBudgetCategory, HomeBudgetItem } from '@api';
import { HomeBudgetService } from '../home-budget.service';
import { HomeBudgetStore } from '../home-budget.store';
import { HomeBudgetTotalComponent } from './total.component';

function item(
  id: number,
  amount: number,
  category: HomeBudgetCategory,
  name = `Expense ${id}`,
): HomeBudgetItem {
  return { id, name, amount, category, spentOn: new Date('2026-11-16'), periodId: 1 };
}

describe('HomeBudgetTotalComponent', () => {
  let fixture: ComponentFixture<HomeBudgetTotalComponent>;
  let store: HomeBudgetStore;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomeBudgetTotalComponent],
      providers: [{ provide: HomeBudgetService, useValue: {} }],
    }).compileComponents();

    store = TestBed.inject(HomeBudgetStore);
    fixture = TestBed.createComponent(HomeBudgetTotalComponent);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('renders the label and zero total without expenses', () => {
    expect(el.classList).toContain('block');
    expect(el.querySelector('p')?.textContent).toContain('Razem w okresie');
    expect(el.querySelector('p span:last-child')?.textContent).toContain('0.00 zł');
  });

  it('renders the sum of all expenses', async () => {
    store.setItems([
      item(1, 10.1, HomeBudgetCategory.FIXED_COSTS),
      item(2, 0.2, HomeBudgetCategory.ENTERTAINMENT),
      item(3, 5, HomeBudgetCategory.UNEXPECTED),
    ]);
    await fixture.whenStable();

    expect(el.querySelector('p span:last-child')?.textContent).toContain('15.30 zł');
  });

  it('renders the sum of filtered expenses only', async () => {
    store.setItems([
      item(1, 10, HomeBudgetCategory.FIXED_COSTS, 'Rent'),
      item(2, 4.5, HomeBudgetCategory.ENTERTAINMENT, 'Cinema'),
    ]);
    store.setFilter('cinema');
    await fixture.whenStable();

    expect(el.querySelector('p span:last-child')?.textContent).toContain('4.50 zł');
  });
});
