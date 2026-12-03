import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CurrentUserDto } from '@api';
import { CurrentUserApiService } from './current-user-api.service';

describe('CurrentUserApiService', () => {
  let service: CurrentUserApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CurrentUserApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('findCurrentUser pobiera użytkownika z adresu /me', () => {
    const user: CurrentUserDto = {
      id: 1,
      name: 'Jan',
      email: 'jan@example.com',
      family: { id: 2 },
    };
    let result: CurrentUserDto | undefined;
    service.findCurrentUser().subscribe((e) => (result = e));

    const req = http.expectOne('/me');
    expect(req.request.method).toBe('GET');
    req.flush(user);

    expect(result).toEqual(user);
  });
});
