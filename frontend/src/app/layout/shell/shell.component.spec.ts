import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTaiga } from '@taiga-ui/core';
import { of } from 'rxjs';
import { AuthService } from '../../shared/auth/auth.service';
import { ShellComponent } from './shell.component';

describe('ShellComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ShellComponent],
      providers: [
        provideTaiga(),
        provideRouter([]),
        { provide: AuthService, useValue: { logout: vi.fn(() => of(undefined)) } },
      ],
    }).compileComponents();
  });

  it('renders sidebar, header and the main router outlet', async () => {
    const fixture = TestBed.createComponent(ShellComponent);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('fa-sidebar')).not.toBeNull();
    expect(el.querySelector('fa-header')).not.toBeNull();
    expect(el.querySelector('main router-outlet')).not.toBeNull();
  });
});
