import { computed, Service, signal } from '@angular/core';
import { Expense } from './expenser.models';

export interface StoreExpense extends Expense {
  loading?: boolean;
}

@Service()
export class ExpenserStore {
  private _expenses = signal<StoreExpense[]>([
    {
      id: '1',
      amount: 2000,
      name: 'Procesor',
      completed: true,
    },
    {
      id: '2',
      amount: 4050,
      name: 'Kanapa do salonu',
      completed: false,
    },
    {
      id: '3',
      amount: 1000,
      name: 'Nosidełko',
      completed: false,
    },
  ]);
  expenses = this._expenses.asReadonly();
  sortedExpenses = computed(() => {
    const list = this._expenses();
    const pending = list.filter((e) => !e.completed);
    const completed = list.filter((e) => e.completed);
    return [...pending, ...completed];
  });

  updateItem(item: StoreExpense): void {
    this._expenses.update((curr) => {
      return curr.map((e) => (e.id === item.id ? item : e));
    });
  }

  removeItem(itemId: string): void {
    this._expenses.update((curr) => {
      return curr.filter((e) => e.id !== itemId);
    });
  }

  setItemLoading(itemId: string): void {
    this._expenses.update((curr) => {
      return curr.map((e) => (e.id === itemId ? { ...e, loading: true } : e));
    });
  }
}
