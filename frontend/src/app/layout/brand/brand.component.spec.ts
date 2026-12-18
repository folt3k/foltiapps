import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Component } from '@angular/core';
import { provideTaiga } from '@taiga-ui/core';
import { BrandComponent } from './brand.component';

@Component({ template: '' })
class EmptyComponent {}

describe('BrandComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BrandComponent],
      providers: [
        provideTaiga(),
        provideRouter([
          { path: '', component: EmptyComponent },
          { path: 'notatki', component: EmptyComponent },
        ]),
      ],
    }).compileComponents();
  });

  it('renders the logo as an accessible link to the home page', async () => {
    const fixture = TestBed.createComponent(BrandComponent);
    await fixture.whenStable();
    const link = (fixture.nativeElement as HTMLElement).querySelector('a');

    expect(link).not.toBeNull();
    expect(link!.getAttribute('href')).toBe('/');
    expect(link!.getAttribute('aria-label')).toContain('strona główna');
    expect(link!.textContent).toContain('smartfamily');
  });

  it('navigates home on click', async () => {
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/notatki');
    const fixture = TestBed.createComponent(BrandComponent);
    await fixture.whenStable();

    (fixture.nativeElement as HTMLElement).querySelector('a')!.click();
    await fixture.whenStable();

    expect(router.url).toBe('/');
  });
});
