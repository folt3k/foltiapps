import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTaiga } from '@taiga-ui/core';
import { HomeBudgetCategory, HomeBudgetItem } from '@api';
import { HOME_BUDGET_CATEGORIES, HOME_BUDGET_CATEGORY_META } from '../home-budget.models';
import { HomeBudgetService } from '../home-budget.service';
import { HomeBudgetStore } from '../home-budget.store';
import { HomeBudgetDataMobileComponent } from './data-mobile.component';

function item(id: number, amount: number, category: HomeBudgetCategory): HomeBudgetItem {
  return { id, name: `Expense ${id}`, amount, category, spentOn: new Date('2026-11-16'), periodId: 1 };
}

describe('HomeBudgetDataMobileComponent', () => {
  let fixture: ComponentFixture<HomeBudgetDataMobileComponent>;
  let store: HomeBudgetStore;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomeBudgetDataMobileComponent],
      providers: [provideTaiga(), { provide: HomeBudgetService, useValue: {} }],
    }).compileComponents();

    store = TestBed.inject(HomeBudgetStore);
    store.setPeriods([{ id: 1, startDate: '2026-10-13', endDate: '2026-11-14' }]);
    store.selectPeriod(1);
    fixture = TestBed.createComponent(HomeBudgetDataMobileComponent);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('renders the period total before the category sections', () => {
    const total = el.querySelector('fa-home-budget-total');
    expect(total).not.toBeNull();
    expect(total?.textContent).toContain('Razem w okresie');
    const section = el.querySelector('fa-home-budget-category-section');
    expect(total!.compareDocumentPosition(section!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('renders one collapsed section per category in order', () => {
    const sections = Array.from(el.querySelectorAll('fa-home-budget-category-section'));
    expect(sections.length).toBe(4);
    HOME_BUDGET_CATEGORIES.forEach((category, i) => {
      expect(sections[i].querySelector('button')?.textContent).toContain(
        HOME_BUDGET_CATEGORY_META[category].label,
      );
      expect(sections[i].querySelector('button')?.getAttribute('aria-expanded')).toBe('false');
    });
    expect(el.querySelectorAll('fa-home-budget-item').length).toBe(0);
  });

  it('shows category totals and the period total', async () => {
    store.setItems([
      item(1, 10.1, HomeBudgetCategory.FIXED_COSTS),
      item(2, 0.2, HomeBudgetCategory.FIXED_COSTS),
      item(3, 5, HomeBudgetCategory.UNEXPECTED),
    ]);
    await fixture.whenStable();

    const buttons = Array.from(el.querySelectorAll('fa-home-budget-category-section button'));
    expect(buttons[0].textContent).toContain('10.30 zł');
    expect(buttons[1].textContent).toContain('0.00 zł');
    expect(buttons[2].textContent).toContain('0.00 zł');
    expect(buttons[3].textContent).toContain('5.00 zł');
    expect(el.querySelector('fa-home-budget-total')?.textContent).toContain('15.30 zł');
  });
});
