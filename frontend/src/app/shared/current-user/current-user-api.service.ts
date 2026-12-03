import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CurrentUserDto } from '@api';

@Service()
export class CurrentUserApiService {
  private http = inject(HttpClient);

  findCurrentUser(): Observable<CurrentUserDto> {
    return this.http.get<CurrentUserDto>(`/me`);
  }
}
