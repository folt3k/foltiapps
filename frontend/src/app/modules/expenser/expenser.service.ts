import { inject, Service } from '@angular/core';
import { ExpenserStore } from './expenser.store';
import { ExpenserApiService } from './expenser-api.service';
import { UiExpenserItem } from './expenser.store';
import { UndoRemoveService } from '../../shared/services/undo-remove.service';
import { nextTempId } from '../../shared/utils/temp-id';
import { catchError, EMPTY, finalize, Observable, tap } from 'rxjs';
import {
  ExpenserItem,
  UpdateExpenserItemDoneStatusDto,
  UpsertExpenserBudgetDto,
  UpsertExpenserItemDto,
} from '@api';

@Service()
export class ExpenserService {
  private apiService = inject(ExpenserApiService);
  private store = inject(ExpenserStore);
  private undoRemove = inject(UndoRemoveService);

  findBudget(): Observable<number> {
    return this.apiService.findBudget().pipe(
      tap((value) => {
        this.store.setBudget(value);
      }),
    );
  }

  updateBudget(value: number): Observable<void> {
    const dto: UpsertExpenserBudgetDto = { value };

    this.store.setBudget(dto.value);
    return this.apiService.updateBudget(dto);
  }

  findItems(): Observable<ExpenserItem[]> {
    return this.apiService.findAllItems().pipe(
      tap((items: ExpenserItem[]) => {
        this.store.setItems(items);
      }),
    );
  }

  addItem(dto: UpsertExpenserItemDto): Observable<ExpenserItem> {
    const tempId = nextTempId();
    this.store.addItem({ id: tempId, name: dto.name, value: dto.value, done: false, loading: true });
    return this.apiService.addItem(dto).pipe(
      tap((addedItem) => {
        this.store.replaceItem(tempId, addedItem);
      }),
      catchError(() => EMPTY),
    );
  }

  editItem(itemId: number, dto: UpsertExpenserItemDto): Observable<void> {
    this.store.setItemLoading(itemId, true);
    return this.apiService.editItem(itemId, dto).pipe(
      tap(() => {
        this.store.editItem(itemId, dto);
      }),
      finalize(() => {
        this.store.setItemLoading(itemId, false);
      }),
    );
  }

  updateItemDoneStatus(itemId: number, isDone: boolean): Observable<void> {
    const dto: UpdateExpenserItemDoneStatusDto = { isDone };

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

  removeItem(item: UiExpenserItem): void {
    const index = this.store.items().findIndex((e) => e.id === item.id);
    this.undoRemove.schedule({
      message: `Usunięto: ${item.name}`,
      hide: () => this.store.removeItem(item.id),
      restore: () => this.store.insertItem({ ...item, loading: false }, index),
      commit: () => this.apiService.removeItem(item.id).pipe(tap(() => this.store.removeItem(item.id))),
    });
  }

  removeAllItems(): Observable<void> {
    this.undoRemove.flush();
    return this.apiService.removeAllItems().pipe(
      tap(() => {
        this.store.setItems([]);
      }),
    );
  }
}
