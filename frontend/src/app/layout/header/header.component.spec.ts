import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTaiga } from '@taiga-ui/core';
import { Subject } from 'rxjs';
import { CurrentUserDto } from '@api';
import { CurrentUserService } from '../../shared/current-user/current-user.service';
import { CurrentUserStore } from '../../shared/current-user/current-user.store';
import { HeaderComponent } from './header.component';

const USER: CurrentUserDto = {
  id: 1,
  name: 'Jan Kowalski',
  email: 'jan@example.com',
  family: { id: 2 },
};

describe('HeaderComponent', () => {
  let fixture: ComponentFixture<HeaderComponent>;
  let el: HTMLElement;
  let store: CurrentUserStore;
  let response: Subject<CurrentUserDto>;
  let service: { loadCurrentUser: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );
    response = new Subject<CurrentUserDto>();
    service = { loadCurrentUser: vi.fn(() => response) };
    await TestBed.configureTestingModule({
      imports: [HeaderComponent],
      providers: [provideTaiga(), provideRouter([]), { provide: CurrentUserService, useValue: service }],
    }).compileComponents();

    store = TestBed.inject(CurrentUserStore);
    fixture = TestBed.createComponent(HeaderComponent);
    el = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('ładuje bieżącego użytkownika przy starcie', () => {
    expect(service.loadCurrentUser).toHaveBeenCalledTimes(1);
    expect(response.observed).toBe(true);
  });

  it('bez użytkownika nie pokazuje danych użytkownika', () => {
    expect(el.textContent).not.toContain(USER.name);
    expect(el.querySelectorAll('button').length).toBe(2);
  });

  it('pokazuje nazwę użytkownika po załadowaniu', async () => {
    store.setUser(USER);
    await fixture.whenStable();

    expect(el.textContent).toContain('Jan Kowalski');
  });

  it('błąd pobierania użytkownika nie psuje nagłówka', async () => {
    expect(() => response.error(new Error('x'))).not.toThrow();
    await fixture.whenStable();

    expect(store.user()).toBeNull();
    expect(el.querySelector('header')).not.toBeNull();
    expect(el.textContent).toContain('Zmień motyw');
  });
});
