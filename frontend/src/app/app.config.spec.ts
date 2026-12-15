import { TestBed } from '@angular/core/testing';
import { TUI_INPUT_NUMBER_OPTIONS } from '@taiga-ui/kit';
import { of } from 'rxjs';
import { appConfig } from './app.config';
import { AuthService } from './shared/auth/auth.service';

describe('appConfig', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        { provide: AuthService, useValue: { restoreSession: () => of(null) } },
      ],
    });
  });

  it('provides global input number options with min 0', () => {
    expect(TestBed.inject(TUI_INPUT_NUMBER_OPTIONS).min).toBe(0);
  });
});
