import { inject, Service } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { CurrentUserDto } from '@api';
import { CurrentUserApiService } from './current-user-api.service';
import { CurrentUserStore } from './current-user.store';

@Service()
export class CurrentUserService {
  private apiService = inject(CurrentUserApiService);
  private store = inject(CurrentUserStore);

  loadCurrentUser(): Observable<CurrentUserDto> {
    return this.apiService.findCurrentUser().pipe(
      tap((user) => {
        this.store.setUser(user);
      }),
    );
  }
}
