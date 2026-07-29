import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { EditExpenseItemDto } from './expenser.dto';
import { map, Observable, timer } from 'rxjs';

@Service()
export class ExpenserApiService {
  private http = inject(HttpClient);

  editItem(dto: EditExpenseItemDto): Observable<void> {
    console.log('Editing item with DTO:', dto);
    return timer(2000).pipe(map(() => undefined));
  }

  removeItem(itemId: string): void {
    console.log('Removing item with ID:', itemId);
  }
}
