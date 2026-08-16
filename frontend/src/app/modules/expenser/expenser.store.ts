import { computed, Service, signal } from '@angular/core';
import { ExpenserItem } from '@api';

export interface UiExpenserItem extends ExpenserItem {
  loading?: boolean;
}

@Service()
export class ExpenserStore {
  private _items = signal<UiExpenserItem[]>([]);
  private _budget = signal<number>(0);
  private _initialized = signal(false);

  items = this._items.asReadonly();
  budget = this._budget.asReadonly();
  initialized = this._initialized.asReadonly();
  remainingBudget = computed(() => {
    return this.budget() - this.itemsTotalValue();
  });
  sortedItems = computed(() => {
    const list = this._items();
    const pending = list.filter((e) => !e.done);
    const completed = list.filter((e) => e.done);
    return [...pending, ...completed];
  });
  itemsTotalValue = computed(() => {
    return this._items().reduce((total, item) => total + item.value, 0);
  });

  setInitialized(): void {
    this._initialized.set(true);
  }

  setItems(items: ExpenserItem[]) {
    this._items.set(items);
  }

  updateItem(item: UiExpenserItem): void {
    this._items.update((curr) => {
      return curr.map((e) => (e.id === item.id ? item : e));
    });
  }

  removeItem(itemId: number): void {
    this._items.update((curr) => {
      return curr.filter((e) => e.id !== itemId);
    });
  }

  setItemLoading(itemId: number): void {
    this._items.update((curr) => {
      return curr.map((e) => (e.id === itemId ? { ...e, loading: true } : e));
    });
  }

  setBudget(budget: number): void {
    this._budget.set(budget);
  }
}
