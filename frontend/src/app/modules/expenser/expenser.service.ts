import { inject, Service } from '@angular/core';
import { ExpenserStore } from './expenser.store';
import { EditExpenseItemDto } from './expenser.dto';
import { ExpenserApiService } from './expenser-api.service';
import { Observable, tap } from 'rxjs';
import { Expense } from './expenser.models';
import { ExpenserItem } from '@api';

@Service()
export class ExpenserService {
  private apiService = inject(ExpenserApiService);
  private store = inject(ExpenserStore);

  findItems(): Observable<ExpenserItem[]> {
    return this.apiService.findAllItems().pipe(
      tap((items: ExpenserItem[]) => {
        this.store.setItems(items);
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

  removeItem(itemId: string): void {
    this.apiService.removeItem(itemId);
  }
}
