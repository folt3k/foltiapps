import { computed, Service, signal } from '@angular/core';
import { HomeBudgetCategory, HomeBudgetItem, HomeBudgetPeriod } from '@api';
import { HomeBudgetCategoryMeta } from './home-budget.models';
import { HOME_BUDGET_CATEGORIES, HOME_BUDGET_CATEGORY_META } from './home-budget.const';
import { formatPeriodLabel } from './home-budget.utils';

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

@Service()
export class HomeBudgetStore {
  private _items = signal<UiHomeBudgetItem[]>([]);
  private _initialized = signal(false);
  private _loading = signal(false);
  private _periods = signal<HomeBudgetPeriod[]>([]);
  private _selectedPeriodId = signal<number | null>(null);
  private _filter = signal('');

  items = this._items.asReadonly();
  initialized = this._initialized.asReadonly();
  loading = this._loading.asReadonly();
  periods = this._periods.asReadonly();
  selectedPeriodId = this._selectedPeriodId.asReadonly();
  filter = this._filter.asReadonly();

  selectedIndex = computed(() => this._periods().findIndex((e) => e.id === this._selectedPeriodId()));
  selectedPeriod = computed<HomeBudgetPeriod | null>(() => this._periods()[this.selectedIndex()] ?? null);
  latestPeriod = computed<HomeBudgetPeriod | null>(() => this._periods().at(-1) ?? null);
  isLatestSelected = computed(() => {
    const selected = this._selectedPeriodId();
    return selected !== null && selected === this.latestPeriod()?.id;
  });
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

  isFiltered = computed(() => this.normalizeText(this._filter()).length > 0);
  filteredItems = computed<UiHomeBudgetItem[]>(() => {
    const phrase = this.normalizeText(this._filter());
    const items = this._items();
    return phrase ? items.filter((e) => this.normalizeText(e.name).includes(phrase)) : items;
  });

  columns = computed<HomeBudgetColumn[]>(() => {
    const items = this.filteredItems();
    return HOME_BUDGET_CATEGORIES.map((category) => {
      const columnItems = items.filter((e) => e.category === category);
      return {
        category,
        meta: HOME_BUDGET_CATEGORY_META[category],
        items: columnItems,
        total: this.sumAmounts(columnItems),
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
  total = computed(() => this.sumAmounts(this.filteredItems()));

  setFilter(filter: string): void {
    this._filter.set(filter);
  }

  setInitialized(): void {
    this._initialized.set(true);
  }

  setLoading(loading: boolean): void {
    this._loading.set(loading);
  }

  setPeriods(periods: HomeBudgetPeriod[]): void {
    this._periods.set(this.sortPeriods(periods));
  }

  addPeriod(period: HomeBudgetPeriod): void {
    this._periods.update((curr) => this.sortPeriods([...curr, period]));
  }

  replacePeriod(period: HomeBudgetPeriod): void {
    this._periods.update((curr) => this.sortPeriods(curr.map((e) => (e.id === period.id ? period : e))));
  }

  removePeriod(periodId: number): void {
    this._periods.update((curr) => curr.filter((e) => e.id !== periodId));
  }

  selectPeriod(periodId: number | null): void {
    this._selectedPeriodId.set(periodId);
  }

  setItems(items: HomeBudgetItem[]): void {
    this._items.set(items);
  }

  addItem(item: UiHomeBudgetItem): void {
    this._items.update((curr) => [...curr, item]);
  }

  replaceItem(itemId: number, item: UiHomeBudgetItem): void {
    this._items.update((curr) => curr.map((e) => (e.id === itemId ? item : e)));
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

  private sumAmounts(items: HomeBudgetItem[]): number {
    return items.reduce((total, item) => total + Math.round(item.amount * 100), 0) / 100;
  }

  private normalizeText(value: string): string {
    return value.toLowerCase().trim();
  }

  private sortPeriods(periods: HomeBudgetPeriod[]): HomeBudgetPeriod[] {
    return [...periods].sort((a, b) => a.startDate.localeCompare(b.startDate));
  }
}
