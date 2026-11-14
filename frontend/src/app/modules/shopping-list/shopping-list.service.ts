import { inject, Service } from '@angular/core';
import { finalize, Observable, tap } from 'rxjs';
import { ShoppingListItem, UpdateShoppingListItemDoneStatusDto, UpsertShoppingListItemDto } from '@api';
import { ShoppingListApiService } from './shopping-list-api.service';
import { ShoppingListStore } from './shopping-list.store';

@Service()
export class ShoppingListService {
  private apiService = inject(ShoppingListApiService);
  private store = inject(ShoppingListStore);

  findItems(): Observable<ShoppingListItem[]> {
    return this.apiService.findAllItems().pipe(
      tap((items) => {
        this.store.setItems(items);
      }),
    );
  }

  addItem(dto: UpsertShoppingListItemDto): Observable<ShoppingListItem> {
    return this.apiService.addItem(dto).pipe(
      tap((addedItem) => {
        this.store.addItem(addedItem);
      }),
    );
  }

  editItem(itemId: number, dto: UpsertShoppingListItemDto): Observable<ShoppingListItem> {
    this.store.setItemLoading(itemId, true);
    return this.apiService.editItem(itemId, dto).pipe(
      tap((editedItem) => {
        this.store.patchItem(itemId, { name: editedItem.name });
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
        this.store.patchItem(itemId, { done: dto.isDone });
      }),
      finalize(() => {
        this.store.setItemLoading(itemId, false);
      }),
    );
  }

  removeItem(itemId: number): Observable<void> {
    return this.apiService.removeItem(itemId).pipe(
      tap(() => {
        this.store.removeItem(itemId);
      }),
    );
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
