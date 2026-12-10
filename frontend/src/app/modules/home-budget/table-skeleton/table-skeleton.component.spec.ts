import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HomeBudgetTableSkeletonComponent } from './table-skeleton.component';

describe('HomeBudgetTableSkeletonComponent', () => {
  let fixture: ComponentFixture<HomeBudgetTableSkeletonComponent>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomeBudgetTableSkeletonComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(HomeBudgetTableSkeletonComponent);
    el = fixture.nativeElement;
  });

  it('by default wraps the drawing in a status region with a label', async () => {
    await fixture.whenStable();

    const region = el.querySelector('fa-skeleton-region');
    expect(region).not.toBeNull();
    expect(region?.getAttribute('role')).toBe('status');
    expect(region?.textContent).toContain('Wczytywanie wydatków');
    expect(region?.querySelector('.card')).not.toBeNull();
  });

  it('without region renders only an aria-hidden drawing', async () => {
    fixture.componentRef.setInput('withRegion', false);
    await fixture.whenStable();

    expect(el.querySelector('fa-skeleton-region')).toBeNull();
    expect(el.querySelector('[role="status"]')).toBeNull();
    const wrapper = el.querySelector('[aria-hidden="true"]');
    expect(wrapper?.querySelector('.card')).not.toBeNull();
  });

  it('renders four category columns with placeholder rows', async () => {
    await fixture.whenStable();

    const columns = el.querySelectorAll('.card > .grid > div');
    expect(columns.length).toBe(4);
    expect(columns[0].classList).toContain('block');
    expect(columns[2].classList).toContain('hidden');
    expect(columns[3].classList).toContain('md:block');
    expect(el.querySelectorAll('.skeleton').length).toBeGreaterThan(0);
  });
});
