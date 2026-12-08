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

  addItem(item: UiExpenserItem): void {
    this._items.update((curr) => [...curr, item]);
  }

  replaceItem(itemId: number, item: UiExpenserItem): void {
    this._items.update((curr) => curr.map((e) => (e.id === itemId ? item : e)));
  }

  editItem(itemId: number, changes: Partial<UiExpenserItem>): void {
    this._items.update((curr) => {
      return curr.map((e) => (e.id === itemId ? { ...e, ...changes } : e));
    });
  }

  insertItem(item: UiExpenserItem, index: number): void {
    this._items.update((curr) => {
      const next = curr.filter((e) => e.id !== item.id);
      next.splice(index < 0 ? next.length : Math.min(index, next.length), 0, item);
      return next;
    });
  }

  removeItem(itemId: number): void {
    this._items.update((curr) => {
      return curr.filter((e) => e.id !== itemId);
    });
  }

  setItemLoading(itemId: number, loading: boolean): void {
    this.editItem(itemId, { loading });
  }

  setBudget(budget: number): void {
    this._budget.set(budget);
  }
}
