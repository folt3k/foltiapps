import { inject, Service } from '@angular/core';
import { ExpenserStore } from './expenser.store';
import { ExpenserApiService } from './expenser-api.service';
import { Observable, tap } from 'rxjs';
import { ExpenserItem, UpsertExpenserBudgetDto, UpsertExpenserItemDto } from '@api';

@Service()
export class ExpenserService {
  private apiService = inject(ExpenserApiService);
  private store = inject(ExpenserStore);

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
    return this.apiService.addItem(dto).pipe(
      tap((addedItem) => {
        this.store.setItems([...this.store.items(), addedItem]);
      }),
    );
  }

  editItem(dto: any): Observable<void> {
    this.store.setItemLoading(dto.id);
    return this.apiService.editItem(dto).pipe(
      tap(() => {
        this.store.updateItem({ ...dto, done: false });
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
}
