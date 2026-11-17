import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTaiga } from '@taiga-ui/core';
import { TuiMonth } from '@taiga-ui/cdk';
import { HomeBudgetCategory, HomeBudgetItem } from '@api';
import { HOME_BUDGET_CATEGORIES, HOME_BUDGET_CATEGORY_META } from '../home-budget.models';
import { HomeBudgetService } from '../home-budget.service';
import { HomeBudgetStore } from '../home-budget.store';
import { HomeBudgetTableComponent } from './table.component';

function item(id: number, amount: number, category: HomeBudgetCategory): HomeBudgetItem {
  return { id, name: `Wydatek ${id}`, amount, category, spentOn: '2026-11-16' };
}

describe('HomeBudgetTableComponent', () => {
  let fixture: ComponentFixture<HomeBudgetTableComponent>;
  let store: HomeBudgetStore;
  let el: HTMLElement;

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-16T12:00:00Z'));
    await TestBed.configureTestingModule({
      imports: [HomeBudgetTableComponent],
      providers: [provideTaiga(), { provide: HomeBudgetService, useValue: {} }],
    }).compileComponents();

    store = TestBed.inject(HomeBudgetStore);
    fixture = TestBed.createComponent(HomeBudgetTableComponent);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renderuje 4 kolumny i komunikat o braku wydatków', () => {
    expect(el.querySelectorAll('thead th').length).toBe(4);
    expect(el.querySelector('tbody')?.textContent).toContain('Brak wydatków w tym miesiącu.');
    expect(el.querySelectorAll('fa-home-budget-add-item').length).toBe(4);
    expect(el.querySelectorAll('tfoot td').length).toBe(4);
  });

  it('renderuje wydatki w wierszach oraz sumy kolumn i miesiąca', async () => {
    store.setItems([
      item(1, 10.1, HomeBudgetCategory.FIXED_COSTS),
      item(2, 0.2, HomeBudgetCategory.FIXED_COSTS),
      item(3, 5, HomeBudgetCategory.UNEXPECTED),
    ]);
    await fixture.whenStable();

    expect(el.querySelectorAll('fa-home-budget-item').length).toBe(3);
    const footer = Array.from(el.querySelectorAll('tfoot td')).map((e) => e.textContent?.trim());
    expect(footer[0]).toContain('10.30 zł');
    expect(footer[1]).toContain('0.00 zł');
    expect(footer[2]).toContain('0.00 zł');
    expect(footer[3]).toContain('5.00 zł');
    expect(el.textContent).toContain('Razem w miesiącu:');
    expect(el.querySelector('p span')?.textContent).toContain('15.30 zł');
    expect(el.querySelector('tbody')?.textContent).not.toContain('Brak wydatków');
  });

  it('ukrywa dodawanie wydatków poza bieżącym miesiącem', async () => {
    store.setMonth(new TuiMonth(2026, 9));
    await fixture.whenStable();
    expect(el.querySelectorAll('fa-home-budget-add-item').length).toBe(0);
    expect(el.querySelector('caption')?.textContent).toContain('Październik 2026');
  });

  it('nadaje nagłówkom, stopce, kolumnom i ikonom klasy kategorii', () => {
    const headers = Array.from(el.querySelectorAll('thead th'));
    const footer = Array.from(el.querySelectorAll('tfoot td'));
    const cols = Array.from(el.querySelectorAll('colgroup col'));
    const icons = Array.from(el.querySelectorAll('thead th tui-icon'));
    expect(cols.length).toBe(4);
    HOME_BUDGET_CATEGORIES.forEach((category, i) => {
      const meta = HOME_BUDGET_CATEGORY_META[category];
      for (const cls of meta.headerClass.split(' ')) {
        expect(headers[i].classList).toContain(cls);
        expect(footer[i].classList).toContain(cls);
      }
      expect(headers[i].classList).toContain('px-3');
      expect(cols[i].getAttribute('class')).toBe(meta.columnClass);
      expect(icons[i].classList).toContain(meta.iconClass);
    });
  });

  it('oddziela kolumny pionowymi liniami', async () => {
    store.setItems([item(1, 10, HomeBudgetCategory.FIXED_COSTS)]);
    await fixture.whenStable();
    const table = el.querySelector('table')!;
    expect(table.classList).toContain('border-collapse');
    const rows = Array.from(el.querySelectorAll('tr'));
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      expect(row.classList).toContain('divide-x');
      expect(row.classList).toContain('divide-line');
    }
  });
});
