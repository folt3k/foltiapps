import { TestBed } from '@angular/core/testing';
import { GoogleIdentityService } from '../../../shared/auth/google-identity.service';
import { GoogleSignInButtonComponent } from './google-sign-in-button.component';

describe('GoogleSignInButtonComponent', () => {
  let google: { renderButton: ReturnType<typeof vi.fn>; releaseButton: ReturnType<typeof vi.fn> };

  async function create() {
    await TestBed.configureTestingModule({
      imports: [GoogleSignInButtonComponent],
      providers: [{ provide: GoogleIdentityService, useValue: google }],
    }).compileComponents();
    const fixture = TestBed.createComponent(GoogleSignInButtonComponent);
    const credentials: string[] = [];
    let failed = 0;
    fixture.componentInstance.credential.subscribe((c) => credentials.push(c));
    fixture.componentInstance.failed.subscribe(() => failed++);
    await fixture.whenStable();
    return { fixture, credentials, failed: () => failed };
  }

  beforeEach(() => {
    google = { renderButton: vi.fn(() => Promise.resolve()), releaseButton: vi.fn() };
  });

  it('renders the Google button into its container', async () => {
    const { fixture } = await create();

    expect(google.renderButton).toHaveBeenCalledTimes(1);
    const [element] = google.renderButton.mock.calls[0];
    expect(fixture.nativeElement.contains(element)).toBe(true);
  });

  it('emits the credential passed to the handler', async () => {
    const { credentials } = await create();
    const handler = google.renderButton.mock.calls[0][1] as (credential: string) => void;

    handler('google-jwt');

    expect(credentials).toEqual(['google-jwt']);
  });

  it('emits failed when rendering fails', async () => {
    google.renderButton.mockImplementation(() => Promise.reject(new Error('x')));
    const { failed } = await create();
    await Promise.resolve();

    expect(failed()).toBe(1);
  });

  it('releases the handler and ignores credentials after destroy', async () => {
    const { fixture, credentials } = await create();
    const handler = google.renderButton.mock.calls[0][1] as (credential: string) => void;

    fixture.destroy();
    handler('late');

    expect(google.releaseButton).toHaveBeenCalledWith(handler);
    expect(credentials).toEqual([]);
  });
});
