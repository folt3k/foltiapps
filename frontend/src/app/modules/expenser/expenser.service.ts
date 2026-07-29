import { inject, Service } from '@angular/core';
import { ExpenserStore } from './expenser.store';
import { EditExpenseItemDto } from './expenser.dto';
import { ExpenserApiService } from './expenser-api.service';
import { Observable, tap } from 'rxjs';

@Service()
export class ExpenserService {
  private apiService = inject(ExpenserApiService);
  private store = inject(ExpenserStore);

  editItem(dto: EditExpenseItemDto): Observable<void> {
    this.store.setItemLoading(dto.id);
    return this.apiService.editItem(dto).pipe(
      tap(() => {
        this.store.updateItem({ ...dto, completed: false });
      }),
    );
  }

  removeItem(itemId: string): void {
    this.apiService.removeItem(itemId);
  }
}
