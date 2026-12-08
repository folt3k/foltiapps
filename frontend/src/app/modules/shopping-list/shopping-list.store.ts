import { computed, Service, signal } from '@angular/core';
import { ShoppingCategory, ShoppingListItem } from '@api';
import { SHOPPING_CATEGORIES } from './shopping-list.models';

export interface UiShoppingListItem extends Omit<ShoppingListItem, 'category'> {
  category: ShoppingCategory | null;
  loading?: boolean;
}

export interface ShoppingListCategoryGroup {
  category: ShoppingCategory;
  items: UiShoppingListItem[];
}

@Service()
export class ShoppingListStore {
  private _items = signal<UiShoppingListItem[]>([]);
  private _initialized = signal(false);
  private _categorizing = signal(false);

  items = this._items.asReadonly();
  initialized = this._initialized.asReadonly();
  categorizing = this._categorizing.asReadonly();
  openItems = computed(() => this._items().filter((e) => !e.done));
  doneItems = computed(() => this._items().filter((e) => e.done));
  grouped = computed(() => this._items().some((e) => e.category !== null));
  groupedItems = computed<ShoppingListCategoryGroup[]>(() => {
    const open = this.openItems();
    return SHOPPING_CATEGORIES.map((category) => ({
      category,
      items: open.filter((e) => (e.category ?? 'OTHER') === category),
    })).filter((group) => group.items.length > 0);
  });

  setInitialized(): void {
    this._initialized.set(true);
  }

  setCategorizing(categorizing: boolean): void {
    this._categorizing.set(categorizing);
  }

  setItems(items: UiShoppingListItem[]): void {
    this._items.set(items);
  }

  addItem(item: UiShoppingListItem): void {
    this._items.update((curr) => [...curr, item]);
  }

  replaceItem(itemId: number, item: UiShoppingListItem): void {
    this._items.update((curr) => curr.map((e) => (e.id === itemId ? item : e)));
  }

  editItem(itemId: number, changes: Partial<UiShoppingListItem>): void {
    this._items.update((curr) => {
      return curr.map((e) => (e.id === itemId ? { ...e, ...changes } : e));
    });
  }

  insertItem(item: UiShoppingListItem, index: number): void {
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
}
