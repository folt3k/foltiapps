import { computed, Service, signal } from '@angular/core';
import { ExpenserItem } from '@api';

export interface UiExpenserItem extends ExpenserItem {
  loading?: boolean;
}

@Service()
export class ExpenserStore {
  private _expenses = signal<UiExpenserItem[]>([]);
  expenses = this._expenses.asReadonly();
  sortedExpenses = computed(() => {
    const list = this._expenses();
    const pending = list.filter((e) => !e.done);
    const completed = list.filter((e) => e.done);
    return [...pending, ...completed];
  });



  setItems(items: ExpenserItem[]) {
    this._expenses.set(items);
  }

  updateItem(item: UiExpenserItem): void {
    this._expenses.update((curr) => {
      return curr.map((e) => (e.id === item.id ? item : e));
    });
  }

  removeItem(itemId: number): void {
    this._expenses.update((curr) => {
      return curr.filter((e) => e.id !== itemId);
    });
  }

  setItemLoading(itemId: number): void {
    this._expenses.update((curr) => {
      return curr.map((e) => (e.id === itemId ? { ...e, loading: true } : e));
    });
  }
}
