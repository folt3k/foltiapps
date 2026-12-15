import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  ExpenserItem,
  UpdateExpenserItemDoneStatusDto,
  UpsertExpenserBudgetDto,
  UpsertExpenserItemDto,
} from '@api';

@Service()
export class ExpenserApiService {
  private http = inject(HttpClient);

  findBudget(): Observable<number> {
    return this.http.get<number>(`/expenser/budget`);
  }

  updateBudget(dto: UpsertExpenserBudgetDto): Observable<void> {
    return this.http.post<void>(`/expenser/budget`, dto);
  }

  findAllItems(): Observable<ExpenserItem[]> {
    return this.http.get<ExpenserItem[]>(`/expenser/items`);
  }

  addItem(dto: UpsertExpenserItemDto): Observable<ExpenserItem> {
    return this.http.post<ExpenserItem>(`/expenser/items`, dto);
  }

  editItem(itemId: number, dto: UpsertExpenserItemDto): Observable<void> {
    return this.http.put<void>(`/expenser/items/${itemId}`, dto);
  }

  updateItemDoneStatus(itemId: number, dto: UpdateExpenserItemDoneStatusDto): Observable<void> {
    return this.http.patch<void>(`/expenser/items/${itemId}/done`, dto);
  }

  removeItem(itemId: number): Observable<void> {
    return this.http.delete<void>(`/expenser/items/${itemId}`);
  }

  removeAllItems(): Observable<void> {
    return this.http.delete<void>(`/expenser/items`);
  }
}
