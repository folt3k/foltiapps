import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTaiga } from '@taiga-ui/core';
import { of, Subject } from 'rxjs';
import { CurrentUserDto } from '@api';
import { CurrentUserService } from '../../shared/current-user/current-user.service';
import { CurrentUserStore } from '../../shared/current-user/current-user.store';
import { AuthService } from '../../shared/auth/auth.service';
import { HeaderComponent } from './header.component';

const USER: CurrentUserDto = {
  id: 1,
  name: 'John Smith',
  email: 'john@example.com',
  family: { id: 2 },
};

describe('HeaderComponent', () => {
  let fixture: ComponentFixture<HeaderComponent>;
  let el: HTMLElement;
  let store: CurrentUserStore;
  let response: Subject<CurrentUserDto>;
  let service: { loadCurrentUser: ReturnType<typeof vi.fn> };
  let auth: { logout: ReturnType<typeof vi.fn> };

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
    auth = { logout: vi.fn(() => of(undefined)) };
    await TestBed.configureTestingModule({
      imports: [HeaderComponent],
      providers: [
        provideTaiga(),
        provideRouter([]),
        { provide: CurrentUserService, useValue: service },
        { provide: AuthService, useValue: auth },
      ],
    }).compileComponents();

    store = TestBed.inject(CurrentUserStore);
    fixture = TestBed.createComponent(HeaderComponent);
    el = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('does not show user data without a user', () => {
    expect(el.textContent).not.toContain(USER.name);
    expect(el.querySelectorAll('button').length).toBe(2);
  });

  it('shows the user name after loading', async () => {
    store.setUser(USER);
    await fixture.whenStable();

    expect(el.textContent).toContain('John Smith');
  });

  it('user loading error does not break the header', async () => {
    expect(() => response.error(new Error('x'))).not.toThrow();
    await fixture.whenStable();

    expect(store.user()).toBeNull();
    expect(el.querySelector('header')).not.toBeNull();
    expect(el.textContent).toContain('Wyloguj się');
  });

  function logoutButton(): HTMLButtonElement {
    const button = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Wyloguj się'),
    );
    if (!button) {
      throw new Error('Logout button not found');
    }
    return button;
  }

  it('shows the logout button also without a user', () => {
    expect(logoutButton().disabled).toBe(false);
  });

  it('logs out and disables the button on click', async () => {
    const pending = new Subject<void>();
    auth.logout.mockReturnValue(pending);
    logoutButton().click();
    await fixture.whenStable();

    expect(auth.logout).toHaveBeenCalledTimes(1);
    expect(logoutButton().disabled).toBe(true);
  });

  it('shows user initials', async () => {
    store.setUser(USER);
    await fixture.whenStable();

    expect(el.textContent).toContain('JS');
    expect(el.textContent).toContain('john@example.com');
  });
});
