import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HomeBudgetSkeletonComponent } from './skeleton.component';

describe('HomeBudgetSkeletonComponent', () => {
  let fixture: ComponentFixture<HomeBudgetSkeletonComponent>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomeBudgetSkeletonComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(HomeBudgetSkeletonComponent);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('renders a single labelled status region', () => {
    const regions = el.querySelectorAll('[role="status"]');
    expect(regions.length).toBe(1);
    expect(regions[0].textContent).toContain('Wczytywanie budżetu domowego');
  });

  it('includes the table skeleton without a nested region', () => {
    const table = el.querySelector('fa-home-budget-table-skeleton');
    expect(table).not.toBeNull();
    expect(table?.querySelector('fa-skeleton-region')).toBeNull();
    expect(table?.querySelector('.card')).not.toBeNull();
  });

  it('applies layout classes to the host', () => {
    expect(el.classList).toContain('mx-auto');
    expect(el.classList).toContain('block');
    expect(el.classList).toContain('max-w-6xl');
  });
});
