import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { HomeBudgetItem, HomeBudgetPeriod, UpsertHomeBudgetItemDto, UpsertHomeBudgetPeriodDto } from '@api';

@Service()
export class HomeBudgetApiService {
  private http = inject(HttpClient);

  findPeriods(): Observable<HomeBudgetPeriod[]> {
    return this.http.get<HomeBudgetPeriod[]>(`/home-budget/periods`);
  }

  addPeriod(dto: UpsertHomeBudgetPeriodDto): Observable<HomeBudgetPeriod> {
    return this.http.post<HomeBudgetPeriod>(`/home-budget/periods`, dto);
  }

  editPeriod(periodId: number, dto: UpsertHomeBudgetPeriodDto): Observable<HomeBudgetPeriod> {
    return this.http.put<HomeBudgetPeriod>(`/home-budget/periods/${periodId}`, dto);
  }

  removePeriod(periodId: number): Observable<void> {
    return this.http.delete<void>(`/home-budget/periods/${periodId}`);
  }

  findItems(periodId: number): Observable<HomeBudgetItem[]> {
    return this.http.get<HomeBudgetItem[]>(`/home-budget/periods/${periodId}/items`);
  }

  addItem(periodId: number, dto: UpsertHomeBudgetItemDto): Observable<HomeBudgetItem> {
    return this.http.post<HomeBudgetItem>(`/home-budget/periods/${periodId}/items`, dto);
  }

  editItem(itemId: number, dto: UpsertHomeBudgetItemDto): Observable<HomeBudgetItem> {
    return this.http.put<HomeBudgetItem>(`/home-budget/items/${itemId}`, dto);
  }

  removeItem(itemId: number): Observable<void> {
    return this.http.delete<void>(`/home-budget/items/${itemId}`);
  }
}
