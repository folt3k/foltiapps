import { computed, Service, signal } from '@angular/core';
import { HomeBudgetCategory, HomeBudgetItem, HomeBudgetPeriod } from '@api';
import {
  HOME_BUDGET_CATEGORIES,
  HOME_BUDGET_CATEGORY_META,
  formatPeriodLabel,
  HomeBudgetCategoryMeta,
} from './home-budget.models';

export interface UiHomeBudgetItem extends HomeBudgetItem {
  loading?: boolean;
}

export interface HomeBudgetColumn {
  category: HomeBudgetCategory;
  meta: HomeBudgetCategoryMeta;
  items: UiHomeBudgetItem[];
  total: number;
}

export interface HomeBudgetCell {
  key: string;
  category: HomeBudgetCategory;
  item?: UiHomeBudgetItem;
}

function sumAmounts(items: HomeBudgetItem[]): number {
  return items.reduce((total, item) => total + Math.round(item.amount * 100), 0) / 100;
}

function sortPeriods(periods: HomeBudgetPeriod[]): HomeBudgetPeriod[] {
  return [...periods].sort((a, b) => a.startDate.localeCompare(b.startDate));
}

@Service()
export class HomeBudgetStore {
  private _items = signal<UiHomeBudgetItem[]>([]);
  private _initialized = signal(false);
  private _loading = signal(false);
  private _periods = signal<HomeBudgetPeriod[]>([]);
  private _selectedPeriodId = signal<number | null>(null);

  items = this._items.asReadonly();
  initialized = this._initialized.asReadonly();
  loading = this._loading.asReadonly();
  periods = this._periods.asReadonly();
  selectedPeriodId = this._selectedPeriodId.asReadonly();

  selectedIndex = computed(() => this._periods().findIndex((e) => e.id === this._selectedPeriodId()));
  selectedPeriod = computed<HomeBudgetPeriod | null>(() => this._periods()[this.selectedIndex()] ?? null);
  hasPeriods = computed(() => this._periods().length > 0);
  hasPrevious = computed(() => this.selectedIndex() > 0);
  hasNext = computed(() => {
    const index = this.selectedIndex();
    return index >= 0 && index < this._periods().length - 1;
  });
  periodLabel = computed(() => {
    const period = this.selectedPeriod();
    return period ? formatPeriodLabel(period) : '';
  });
  lastUpdateDate = computed(() => {
    if (!this.items().length) {
      return null;
    }
    return this.items()[this.items().length - 1].spentOn;
  });

  columns = computed<HomeBudgetColumn[]>(() => {
    const items = this._items();
    return HOME_BUDGET_CATEGORIES.map((category) => {
      const columnItems = items.filter((e) => e.category === category);
      return {
        category,
        meta: HOME_BUDGET_CATEGORY_META[category],
        items: columnItems,
        total: sumAmounts(columnItems),
      };
    });
  });
  rowIndexes = computed(() => {
    const rows = Math.max(0, ...this.columns().map((e) => e.items.length));
    return Array.from({ length: rows }, (_, i) => i);
  });
  rows = computed<HomeBudgetCell[][]>(() => {
    const columns = this.columns();
    return this.rowIndexes().map((row) =>
      columns.map((column) => {
        const item = column.items[row];
        return { key: `${column.category}-${item?.id ?? 'empty'}`, category: column.category, item };
      }),
    );
  });
  total = computed(() => sumAmounts(this._items()));

  setInitialized(): void {
    this._initialized.set(true);
  }

  setLoading(loading: boolean): void {
    this._loading.set(loading);
  }

  setPeriods(periods: HomeBudgetPeriod[]): void {
    this._periods.set(sortPeriods(periods));
  }

  addPeriod(period: HomeBudgetPeriod): void {
    this._periods.update((curr) => sortPeriods([...curr, period]));
  }

  selectPeriod(periodId: number | null): void {
    this._selectedPeriodId.set(periodId);
  }

  setItems(items: HomeBudgetItem[]): void {
    this._items.set(items);
  }

  addItem(item: HomeBudgetItem): void {
    this._items.update((curr) => [...curr, item]);
  }

  editItem(itemId: number, changes: Partial<UiHomeBudgetItem>): void {
    this._items.update((curr) => curr.map((e) => (e.id === itemId ? { ...e, ...changes } : e)));
  }

  insertItem(item: UiHomeBudgetItem, index: number): void {
    this._items.update((curr) => {
      const next = curr.filter((e) => e.id !== item.id);
      next.splice(index < 0 ? next.length : Math.min(index, next.length), 0, item);
      return next;
    });
  }

  removeItem(itemId: number): void {
    this._items.update((curr) => curr.filter((e) => e.id !== itemId));
  }

  setItemLoading(itemId: number, loading: boolean): void {
    this.editItem(itemId, { loading });
  }
}
