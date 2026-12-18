import { inject, Service } from '@angular/core';
import { catchError, EMPTY, finalize, Observable, of, switchMap, tap } from 'rxjs';
import { TuiDay, TuiDayRange } from '@taiga-ui/cdk';
import { HomeBudgetItem, HomeBudgetPeriod, UpsertHomeBudgetItemDto } from '@api';
import { HomeBudgetApiService } from './home-budget-api.service';
import { HomeBudgetStore, UiHomeBudgetItem } from './home-budget.store';
import { UndoRemoveService } from '../../shared/services/undo-remove.service';
import { nextTempId } from '../../shared/utils/temp-id';
import { toIsoDate, toTuiDay } from './home-budget.utils';

@Service()
export class HomeBudgetService {
  private apiService = inject(HomeBudgetApiService);
  private store = inject(HomeBudgetStore);
  private undoRemove = inject(UndoRemoveService);

  init(): Observable<HomeBudgetItem[]> {
    return this.apiService.findPeriods().pipe(
      tap((periods) => {
        this.store.setPeriods(periods);
      }),
      switchMap(() => {
        const refresh = this.store.initialized();
        const period =
          (refresh ? this.store.selectedPeriod() : null) ??
          this.findInitialPeriod(this.store.periods(), TuiDay.currentLocal());
        if (!period) {
          this.store.selectPeriod(null);
          this.store.setItems([]);
          return of([]);
        }
        return this.loadItems(period.id, !refresh);
      }),
    );
  }

  loadItems(periodId: number, showLoading = true): Observable<HomeBudgetItem[]> {
    this.store.setLoading(showLoading);
    return this.apiService.findItems(periodId).pipe(
      tap((items) => {
        this.store.selectPeriod(periodId);
        this.store.setItems(items);
      }),
      finalize(() => {
        this.store.setLoading(false);
      }),
    );
  }

  changePeriod(offset: number): Observable<HomeBudgetItem[]> {
    const next = this.store.periods()[this.store.selectedIndex() + offset];
    if (this.store.selectedIndex() < 0 || !next) {
      return EMPTY;
    }
    return this.loadItems(next.id);
  }

  addPeriod(range: TuiDayRange): Observable<HomeBudgetPeriod> {
    return this.apiService.addPeriod({ startDate: toIsoDate(range.from), endDate: toIsoDate(range.to) }).pipe(
      tap((period) => {
        this.store.addPeriod(period);
        this.store.selectPeriod(period.id);
        this.store.setItems([]);
      }),
    );
  }

  editPeriod(periodId: number, range: TuiDayRange): Observable<HomeBudgetPeriod> {
    return this.apiService
      .editPeriod(periodId, { startDate: toIsoDate(range.from), endDate: toIsoDate(range.to) })
      .pipe(
        tap((period) => {
          this.store.replacePeriod(period);
        }),
      );
  }

  removePeriod(periodId: number): Observable<HomeBudgetItem[]> {
    return this.apiService.removePeriod(periodId).pipe(
      tap(() => {
        this.store.removePeriod(periodId);
        this.store.selectPeriod(this.store.latestPeriod()?.id ?? null);
        this.store.setItems([]);
      }),
      switchMap(() => {
        const latest = this.store.latestPeriod();
        return latest ? this.loadItems(latest.id).pipe(catchError(() => of([]))) : of([]);
      }),
    );
  }

  addItem(dto: UpsertHomeBudgetItemDto): Observable<HomeBudgetItem> {
    const periodId = this.store.selectedPeriodId();
    if (periodId === null) {
      return EMPTY;
    }
    const tempId = nextTempId();
    this.store.addItem({ ...dto, id: tempId, periodId, spentOn: new Date(), loading: true });
    return this.apiService.addItem(periodId, dto).pipe(
      tap((item) => {
        this.store.replaceItem(tempId, item);
      }),
      catchError(() => EMPTY),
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

  removeItem(item: UiHomeBudgetItem): void {
    const index = this.store.items().findIndex((e) => e.id === item.id);
    this.undoRemove.schedule({
      message: `Usunięto: ${item.name}`,
      hide: () => this.store.removeItem(item.id),
      restore: () => {
        if (item.periodId === this.store.selectedPeriodId()) {
          this.store.insertItem({ ...item, loading: false }, index);
        }
      },
      commit: () => this.apiService.removeItem(item.id).pipe(tap(() => this.store.removeItem(item.id))),
    });
  }

  private findInitialPeriod(periods: HomeBudgetPeriod[], today: TuiDay): HomeBudgetPeriod | null {
    const current = periods.find(
      (e) => toTuiDay(e.startDate).daySameOrBefore(today) && today.daySameOrBefore(toTuiDay(e.endDate)),
    );
    return current ?? periods.at(-1) ?? null;
  }
}
