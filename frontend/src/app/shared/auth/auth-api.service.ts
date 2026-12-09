import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AccessTokenDto, GoogleLoginDto } from '@api';

@Service()
export class AuthApiService {
  private http = inject(HttpClient);

  loginWithGoogle(dto: GoogleLoginDto): Observable<AccessTokenDto> {
    return this.http.post<AccessTokenDto>(`/auth/google`, dto, { withCredentials: true });
  }

  refresh(): Observable<AccessTokenDto> {
    return this.http.post<AccessTokenDto>(`/auth/refresh`, null, { withCredentials: true });
  }

  logout(): Observable<void> {
    return this.http.post<void>(`/auth/logout`, null, { withCredentials: true });
  }
}
