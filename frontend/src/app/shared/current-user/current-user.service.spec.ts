import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { CurrentUserDto } from '@api';
import { CurrentUserApiService } from './current-user-api.service';
import { CurrentUserService } from './current-user.service';
import { CurrentUserStore } from './current-user.store';

const USER: CurrentUserDto = {
  id: 1,
  name: 'Jan',
  email: 'jan@example.com',
  family: { id: 2 },
};

describe('CurrentUserService', () => {
  let service: CurrentUserService;
  let store: CurrentUserStore;
  let api: { findCurrentUser: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    api = { findCurrentUser: vi.fn(() => of(USER)) };
    TestBed.configureTestingModule({
      providers: [{ provide: CurrentUserApiService, useValue: api }],
    });
    service = TestBed.inject(CurrentUserService);
    store = TestBed.inject(CurrentUserStore);
  });

  it('loadCurrentUser zapisuje użytkownika w store i przekazuje go dalej', () => {
    let result: CurrentUserDto | undefined;
    service.loadCurrentUser().subscribe((e) => (result = e));

    expect(api.findCurrentUser).toHaveBeenCalledTimes(1);
    expect(result).toEqual(USER);
    expect(store.user()).toEqual(USER);
  });

  it('nie wysyła żądania bez subskrypcji', () => {
    service.loadCurrentUser();

    expect(store.user()).toBeNull();
  });

  it('ustawia użytkownika dopiero po odpowiedzi', () => {
    const response = new Subject<CurrentUserDto>();
    api.findCurrentUser.mockReturnValue(response);
    service.loadCurrentUser().subscribe();

    expect(store.user()).toBeNull();
    response.next(USER);
    expect(store.user()).toEqual(USER);
  });

  it('przy błędzie przekazuje błąd i nie zmienia store', () => {
    store.setUser(USER);
    api.findCurrentUser.mockReturnValue(throwError(() => new Error('x')));
    let failed = false;
    service.loadCurrentUser().subscribe({ error: () => (failed = true) });

    expect(failed).toBe(true);
    expect(store.user()).toEqual(USER);
  });
});
