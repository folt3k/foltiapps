import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { EditExpenseItemDto } from './expenser.dto';
import { map, Observable, timer } from 'rxjs';
import { ExpenserItem, UpsertExpenserBudgetDto, UpsertExpenserItemDto } from '@api';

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

  editItem(dto: EditExpenseItemDto): Observable<void> {
    console.log('Editing item with DTO:', dto);
    return timer(2000).pipe(map(() => undefined));
  }

  removeItem(itemId: number): Observable<void> {
    return this.http.delete<void>(`/expenser/items/${itemId}`);
  }
}
