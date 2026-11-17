import { TestBed } from '@angular/core/testing';
import { TuiMonth } from '@taiga-ui/cdk';
import { HomeBudgetCategory, HomeBudgetItem } from '@api';
import { HomeBudgetStore } from './home-budget.store';
import { HOME_BUDGET_CATEGORIES } from './home-budget.models';

function item(id: number, amount: number, category: HomeBudgetCategory): HomeBudgetItem {
  return { id, name: `Wydatek ${id}`, amount, category, spentOn: '2026-11-16' };
}

describe('HomeBudgetStore', () => {
  let store: HomeBudgetStore;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-16T12:00:00Z'));
    TestBed.configureTestingModule({});
    store = TestBed.inject(HomeBudgetStore);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('startuje w bieżącym miesiącu UTC', () => {
    expect(store.month().year).toBe(2026);
    expect(store.month().month).toBe(10);
    expect(store.isCurrentMonth()).toBe(true);
    expect(store.monthLabel()).toBe('Listopad 2026');
  });

  it('wyznacza bieżący miesiąc w UTC, a nie w czasie lokalnym', () => {
    vi.setSystemTime(new Date('2026-12-01T01:30:00Z'));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    const utcStore = TestBed.inject(HomeBudgetStore);
    expect(utcStore.month().month).toBe(11);
    expect(utcStore.monthLabel()).toBe('Grudzień 2026');
  });

  it('isCurrentMonth zwraca false dla poprzedniego miesiąca', () => {
    store.setMonth(new TuiMonth(2026, 9));
    expect(store.isCurrentMonth()).toBe(false);
    expect(store.monthLabel()).toBe('Październik 2026');
  });

  it('monthLabel obsługuje styczeń i grudzień', () => {
    store.setMonth(new TuiMonth(2025, 0));
    expect(store.monthLabel()).toBe('Styczeń 2025');
    store.setMonth(new TuiMonth(2025, 11));
    expect(store.monthLabel()).toBe('Grudzień 2025');
  });

  it('columns zawiera 4 kolumny w stałej kolejności, także bez wydatków', () => {
    const columns = store.columns();
    expect(columns.map((e) => e.category)).toEqual(HOME_BUDGET_CATEGORIES);
    expect(columns.every((e) => e.items.length === 0 && e.total === 0)).toBe(true);
    expect(columns[0].meta.label).toBe('Koszty stałe / Przetrwanie');
    expect(store.rowIndexes()).toEqual([]);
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

  it('rowIndexes odpowiada najdłuższej kolumnie', () => {
    store.setItems([
      item(1, 1, HomeBudgetCategory.FIXED_COSTS),
      item(2, 1, HomeBudgetCategory.UNEXPECTED),
      item(3, 1, HomeBudgetCategory.UNEXPECTED),
      item(4, 1, HomeBudgetCategory.UNEXPECTED),
    ]);
    expect(store.rowIndexes()).toEqual([0, 1, 2]);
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

  it('isInMonth porównuje rok i miesiąc daty yyyy-MM-dd z miesiącem w store', () => {
    expect(store.isInMonth('2026-11-01')).toBe(true);
    expect(store.isInMonth('2026-11-30')).toBe(true);
    expect(store.isInMonth('2026-10-31')).toBe(false);
    expect(store.isInMonth('2026-12-01')).toBe(false);
    expect(store.isInMonth('2025-11-16')).toBe(false);
    store.setMonth(new TuiMonth(2026, 0));
    expect(store.isInMonth('2026-01-15')).toBe(true);
    expect(store.isInMonth('2025-12-31')).toBe(false);
    store.setMonth(new TuiMonth(2025, 11));
    expect(store.isInMonth('2025-12-31')).toBe(true);
    expect(store.isInMonth('2026-01-01')).toBe(false);
  });

  it('setInitialized i setLoading ustawiają flagi', () => {
    expect(store.initialized()).toBe(false);
    store.setInitialized();
    expect(store.initialized()).toBe(true);
    store.setLoading(true);
    expect(store.loading()).toBe(true);
  });
});
