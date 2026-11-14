import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ShoppingListItem, UpdateShoppingListItemDoneStatusDto, UpsertShoppingListItemDto } from '@api';

@Service()
export class ShoppingListApiService {
  private http = inject(HttpClient);

  findAllItems(): Observable<ShoppingListItem[]> {
    return this.http.get<ShoppingListItem[]>(`/shopping-list/items`);
  }

  addItem(dto: UpsertShoppingListItemDto): Observable<ShoppingListItem> {
    return this.http.post<ShoppingListItem>(`/shopping-list/items`, dto);
  }

  editItem(itemId: number, dto: UpsertShoppingListItemDto): Observable<ShoppingListItem> {
    return this.http.put<ShoppingListItem>(`/shopping-list/items/${itemId}`, dto);
  }

  updateItemDoneStatus(itemId: number, dto: UpdateShoppingListItemDoneStatusDto): Observable<void> {
    return this.http.patch<void>(`/shopping-list/items/${itemId}/done`, dto);
  }

  removeItem(itemId: number): Observable<void> {
    return this.http.delete<void>(`/shopping-list/items/${itemId}`);
  }

  removeAllItems(): Observable<void> {
    return this.http.delete<void>(`/shopping-list/items`);
  }

  categorize(): Observable<ShoppingListItem[]> {
    return this.http.post<ShoppingListItem[]>(`/shopping-list/items/categorize`, null);
  }
}
