import { inject, Service } from '@angular/core';
import { catchError, EMPTY, finalize, Observable, tap } from 'rxjs';
import { ShoppingListItem, UpdateShoppingListItemDoneStatusDto, UpsertShoppingListItemDto } from '@api';
import { ShoppingListApiService } from './shopping-list-api.service';
import { ShoppingListStore, UiShoppingListItem } from './shopping-list.store';
import { UndoRemoveService } from '../../shared/services/undo-remove.service';
import { nextTempId } from '../../shared/utils/temp-id';

@Service()
export class ShoppingListService {
  private apiService = inject(ShoppingListApiService);
  private store = inject(ShoppingListStore);
  private undoRemove = inject(UndoRemoveService);

  findItems(): Observable<ShoppingListItem[]> {
    return this.apiService.findAllItems().pipe(
      tap((items) => {
        this.store.setItems(items);
      }),
    );
  }

  addItem(dto: UpsertShoppingListItemDto): Observable<ShoppingListItem> {
    const tempId = nextTempId();
    this.store.addItem({ id: tempId, name: dto.name, done: false, category: null, loading: true });
    return this.apiService.addItem(dto).pipe(
      tap((addedItem) => {
        this.store.replaceItem(tempId, addedItem);
      }),
      catchError(() => EMPTY),
    );
  }

  editItem(itemId: number, dto: UpsertShoppingListItemDto): Observable<ShoppingListItem> {
    this.store.setItemLoading(itemId, true);
    return this.apiService.editItem(itemId, dto).pipe(
      tap((editedItem) => {
        this.store.editItem(itemId, { name: editedItem.name });
      }),
      finalize(() => {
        this.store.setItemLoading(itemId, false);
      }),
    );
  }

  updateItemDoneStatus(itemId: number, isDone: boolean): Observable<void> {
    const dto: UpdateShoppingListItemDoneStatusDto = { isDone };

    this.store.setItemLoading(itemId, true);
    return this.apiService.updateItemDoneStatus(itemId, dto).pipe(
      tap(() => {
        this.store.editItem(itemId, { done: dto.isDone });
      }),
      finalize(() => {
        this.store.setItemLoading(itemId, false);
      }),
    );
  }

  removeItem(item: UiShoppingListItem): void {
    const index = this.store.items().findIndex((e) => e.id === item.id);
    this.undoRemove.schedule({
      message: `Usunięto: ${item.name}`,
      hide: () => this.store.removeItem(item.id),
      restore: () => this.store.insertItem({ ...item, loading: false }, index),
      commit: () => this.apiService.removeItem(item.id).pipe(tap(() => this.store.removeItem(item.id))),
    });
  }

  removeAllItems(): Observable<void> {
    return this.apiService.removeAllItems().pipe(
      tap(() => {
        this.store.setItems([]);
      }),
    );
  }

  categorize(): Observable<ShoppingListItem[]> {
    this.store.setCategorizing(true);
    return this.apiService.categorize().pipe(
      tap((items) => {
        this.store.setItems(items);
      }),
      finalize(() => {
        this.store.setCategorizing(false);
      }),
    );
  }
}
