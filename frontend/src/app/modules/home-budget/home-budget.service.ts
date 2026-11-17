import { inject, Service } from '@angular/core';
import { EMPTY, finalize, Observable, tap } from 'rxjs';
import { TuiMonth } from '@taiga-ui/cdk';
import { HomeBudgetCategory, HomeBudgetItem, UpsertHomeBudgetItemDto } from '@api';
import { HomeBudgetApiService } from './home-budget-api.service';
import { HomeBudgetStore, UiHomeBudgetItem } from './home-budget.store';

@Service()
export class HomeBudgetService {
  private apiService = inject(HomeBudgetApiService);
  private store = inject(HomeBudgetStore);

  loadItems(month: TuiMonth = this.store.month()): Observable<HomeBudgetItem[]> {
    this.store.setLoading(true);
    return this.apiService.findItems(month.year, month.month + 1).pipe(
      tap((items) => {
        this.store.setMonth(month);
        this.store.setItems(items);
      }),
      finalize(() => {
        this.store.setLoading(false);
      }),
    );
  }

  changeMonth(offset: number): Observable<HomeBudgetItem[]> {
    const next = this.store.month().append({ month: offset });
    if (!next.monthSameOrBefore(TuiMonth.currentUtc())) {
      return EMPTY;
    }
    return this.loadItems(next);
  }

  addItem(dto: UpsertHomeBudgetItemDto): Observable<HomeBudgetItem> {
    return this.apiService.addItem(dto).pipe(
      tap((item) => {
        if (this.store.isInMonth(item.spentOn)) {
          this.store.addItem(item);
        }
      }),
    );
  }

  editItem(itemId: number, dto: UpsertHomeBudgetItemDto): Observable<HomeBudgetItem> {
    this.store.setItemLoading(itemId, true);
    return this.apiService.editItem(itemId, dto).pipe(
      tap((item) => {
        this.store.editItem(itemId, { name: item.name, amount: item.amount, category: item.category });
      }),
      finalize(() => {
        this.store.setItemLoading(itemId, false);
      }),
    );
  }

  moveItem(item: UiHomeBudgetItem, category: HomeBudgetCategory): Observable<HomeBudgetItem> {
    return this.editItem(item.id, { name: item.name, amount: item.amount, category });
  }

  removeItem(itemId: number): Observable<void> {
    this.store.setItemLoading(itemId, true);
    return this.apiService.removeItem(itemId).pipe(
      tap(() => {
        this.store.removeItem(itemId);
      }),
      finalize(() => {
        this.store.setItemLoading(itemId, false);
      }),
    );
  }
}
