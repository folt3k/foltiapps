import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { HomeBudgetItem, UpsertHomeBudgetItemDto } from '@api';

@Service()
export class HomeBudgetApiService {
  private http = inject(HttpClient);

  findItems(year: number, month: number): Observable<HomeBudgetItem[]> {
    return this.http.get<HomeBudgetItem[]>(`/home-budget/items`, { params: { year, month } });
  }

  addItem(dto: UpsertHomeBudgetItemDto): Observable<HomeBudgetItem> {
    return this.http.post<HomeBudgetItem>(`/home-budget/items`, dto);
  }

  editItem(itemId: number, dto: UpsertHomeBudgetItemDto): Observable<HomeBudgetItem> {
    return this.http.put<HomeBudgetItem>(`/home-budget/items/${itemId}`, dto);
  }

  removeItem(itemId: number): Observable<void> {
    return this.http.delete<void>(`/home-budget/items/${itemId}`);
  }
}
