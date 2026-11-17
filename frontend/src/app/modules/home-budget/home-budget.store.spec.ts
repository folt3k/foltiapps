import { TestBed } from '@angular/core/testing';
import { HomeBudgetCategory, HomeBudgetItem, HomeBudgetPeriod } from '@api';
import { HomeBudgetStore } from './home-budget.store';
import { HOME_BUDGET_CATEGORIES } from './home-budget.models';

function item(id: number, amount: number, category: HomeBudgetCategory): HomeBudgetItem {
  return { id, name: `Wydatek ${id}`, amount, category, spentOn: '2026-11-16', periodId: 1 };
}

function period(id: number, startDate: string, endDate: string): HomeBudgetPeriod {
  return { id, startDate, endDate };
}

describe('HomeBudgetStore', () => {
  let store: HomeBudgetStore;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    store = TestBed.inject(HomeBudgetStore);
  });

  it('startuje bez okresów i bez wybranego okresu', () => {
    expect(store.periods()).toEqual([]);
    expect(store.hasPeriods()).toBe(false);
    expect(store.selectedPeriodId()).toBeNull();
    expect(store.selectedPeriod()).toBeNull();
    expect(store.selectedIndex()).toBe(-1);
    expect(store.hasPrevious()).toBe(false);
    expect(store.hasNext()).toBe(false);
    expect(store.periodLabel()).toBe('');
  });

  it('setPeriods sortuje okresy po dacie początku', () => {
    store.setPeriods([
      period(3, '2026-12-15', '2027-01-14'),
      period(1, '2026-10-13', '2026-11-14'),
      period(2, '2026-11-15', '2026-12-14'),
    ]);
    expect(store.periods().map((e) => e.id)).toEqual([1, 2, 3]);
    expect(store.hasPeriods()).toBe(true);
  });

  it('addPeriod wstawia okres w kolejności dat', () => {
    store.setPeriods([period(1, '2026-10-13', '2026-11-14'), period(3, '2026-12-15', '2027-01-14')]);
    store.addPeriod(period(2, '2026-11-15', '2026-12-14'));
    expect(store.periods().map((e) => e.id)).toEqual([1, 2, 3]);
    store.addPeriod(period(0, '2026-01-01', '2026-01-31'));
    expect(store.periods().map((e) => e.id)).toEqual([0, 1, 2, 3]);
  });

  it('selectPeriod wyznacza wybrany okres, indeks, etykietę i nawigację', () => {
    store.setPeriods([
      period(1, '2026-10-13', '2026-11-14'),
      period(2, '2026-11-15', '2026-12-14'),
      period(3, '2026-12-15', '2027-01-14'),
    ]);

    store.selectPeriod(1);
    expect(store.selectedIndex()).toBe(0);
    expect(store.selectedPeriod()?.id).toBe(1);
    expect(store.periodLabel()).toBe('13.10.2026 – 14.11.2026');
    expect(store.hasPrevious()).toBe(false);
    expect(store.hasNext()).toBe(true);

    store.selectPeriod(2);
    expect(store.hasPrevious()).toBe(true);
    expect(store.hasNext()).toBe(true);

    store.selectPeriod(3);
    expect(store.hasPrevious()).toBe(true);
    expect(store.hasNext()).toBe(false);
    expect(store.periodLabel()).toBe('15.12.2026 – 14.01.2027');
  });

  it('nieistniejący lub pusty wybór nie daje okresu ani nawigacji', () => {
    store.setPeriods([period(1, '2026-10-13', '2026-11-14'), period(2, '2026-11-15', '2026-12-14')]);
    store.selectPeriod(99);
    expect(store.selectedPeriod()).toBeNull();
    expect(store.hasPrevious()).toBe(false);
    expect(store.hasNext()).toBe(false);
    expect(store.periodLabel()).toBe('');
    store.selectPeriod(null);
    expect(store.selectedIndex()).toBe(-1);
  });

  it('indeks wybranego okresu aktualizuje się po dodaniu wcześniejszego okresu', () => {
    store.setPeriods([period(2, '2026-11-15', '2026-12-14')]);
    store.selectPeriod(2);
    expect(store.hasPrevious()).toBe(false);
    store.addPeriod(period(1, '2026-10-13', '2026-11-14'));
    expect(store.selectedIndex()).toBe(1);
    expect(store.hasPrevious()).toBe(true);
  });

  it('columns zawiera 4 kolumny w stałej kolejności, także bez wydatków', () => {
    const columns = store.columns();
    expect(columns.map((e) => e.category)).toEqual(HOME_BUDGET_CATEGORIES);
    expect(columns.every((e) => e.items.length === 0 && e.total === 0)).toBe(true);
    expect(columns[0].meta.label).toBe('Koszty stałe');
    expect(store.rowIndexes()).toEqual([]);
    expect(store.rows()).toEqual([]);
    expect(store.total()).toBe(0);
  });

  it('columns grupuje wydatki według kategorii z zachowaniem kolejności', () => {
    store.setItems([
      item(1, 10, HomeBudgetCategory.FIXED_COSTS),
      item(2, 20, HomeBudgetCategory.UNEXPECTED),
      item(3, 30, HomeBudgetCategory.FIXED_COSTS),
    ]);
    const columns = store.columns();
    expect(columns[0].items.map((e) => e.id)).toEqual([1, 3]);
    expect(columns[1].items).toEqual([]);
    expect(columns[2].items).toEqual([]);
    expect(columns[3].items.map((e) => e.id)).toEqual([2]);
  });

  it('sumuje kwoty w groszach bez błędów zmiennoprzecinkowych', () => {
    store.setItems([
      item(1, 0.1, HomeBudgetCategory.ENTERTAINMENT),
      item(2, 0.2, HomeBudgetCategory.ENTERTAINMENT),
      item(3, 1.15, HomeBudgetCategory.CULTURE_DEVELOPMENT),
      item(4, 2.35, HomeBudgetCategory.CULTURE_DEVELOPMENT),
    ]);
    const columns = store.columns();
    expect(columns[1].total).toBe(0.3);
    expect(columns[2].total).toBe(3.5);
    expect(store.total()).toBe(3.8);
  });

  it('rowIndexes i rows odpowiadają najdłuższej kolumnie', () => {
    store.setItems([
      item(1, 1, HomeBudgetCategory.FIXED_COSTS),
      item(2, 1, HomeBudgetCategory.UNEXPECTED),
      item(3, 1, HomeBudgetCategory.UNEXPECTED),
      item(4, 1, HomeBudgetCategory.UNEXPECTED),
    ]);
    expect(store.rowIndexes()).toEqual([0, 1, 2]);
    const rows = store.rows();
    expect(rows.length).toBe(3);
    expect(rows[0].map((e) => e.item?.id)).toEqual([1, undefined, undefined, 2]);
    expect(rows[2][0].key).toBe('FIXED_COSTS-empty');
  });

  it('addItem, editItem, removeItem i setItemLoading aktualizują listę', () => {
    store.setItems([item(1, 5, HomeBudgetCategory.FIXED_COSTS)]);
    store.addItem(item(2, 7, HomeBudgetCategory.FIXED_COSTS));
    expect(store.items().map((e) => e.id)).toEqual([1, 2]);

    store.editItem(1, { category: HomeBudgetCategory.UNEXPECTED, amount: 6 });
    expect(store.items()[0]).toMatchObject({ id: 1, amount: 6, category: HomeBudgetCategory.UNEXPECTED });
    expect(store.columns()[3].total).toBe(6);

    store.setItemLoading(2, true);
    expect(store.items()[1].loading).toBe(true);

    store.removeItem(1);
    expect(store.items().map((e) => e.id)).toEqual([2]);
  });

  it('setInitialized i setLoading ustawiają flagi', () => {
    expect(store.initialized()).toBe(false);
    store.setInitialized();
    expect(store.initialized()).toBe(true);
    store.setLoading(true);
    expect(store.loading()).toBe(true);
  });
});
