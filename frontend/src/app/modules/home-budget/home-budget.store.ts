import { computed, Service, signal } from '@angular/core';
import { TuiMonth } from '@taiga-ui/cdk';
import { HomeBudgetCategory, HomeBudgetItem } from '@api';
import {
  HOME_BUDGET_CATEGORIES,
  HOME_BUDGET_CATEGORY_META,
  HOME_BUDGET_MONTH_LABELS,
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

@Service()
export class HomeBudgetStore {
  private _items = signal<UiHomeBudgetItem[]>([]);
  private _initialized = signal(false);
  private _loading = signal(false);
  private _month = signal(TuiMonth.currentUtc());

  items = this._items.asReadonly();
  initialized = this._initialized.asReadonly();
  loading = this._loading.asReadonly();
  month = this._month.asReadonly();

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
  isCurrentMonth = computed(() => this._month().monthSame(TuiMonth.currentUtc()));
  monthLabel = computed(() => {
    const month = this._month();
    return `${HOME_BUDGET_MONTH_LABELS[month.month]} ${month.year}`;
  });

  isInMonth(date: string): boolean {
    const [year, month] = date.split('-').map(Number);
    const current = this._month();
    return current.year === year && current.month + 1 === month;
  }

  setInitialized(): void {
    this._initialized.set(true);
  }

  setLoading(loading: boolean): void {
    this._loading.set(loading);
  }

  setMonth(month: TuiMonth): void {
    this._month.set(month);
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

  removeItem(itemId: number): void {
    this._items.update((curr) => curr.filter((e) => e.id !== itemId));
  }

  setItemLoading(itemId: number, loading: boolean): void {
    this.editItem(itemId, { loading });
  }
}
