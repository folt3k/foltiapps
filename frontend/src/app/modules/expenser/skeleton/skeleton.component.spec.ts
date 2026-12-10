import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ExpenserSkeletonComponent } from './skeleton.component';

describe('ExpenserSkeletonComponent', () => {
  let fixture: ComponentFixture<ExpenserSkeletonComponent>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ExpenserSkeletonComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ExpenserSkeletonComponent);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('renders a labelled status region', () => {
    const region = el.querySelector('fa-skeleton-region');
    expect(region?.getAttribute('role')).toBe('status');
    expect(region?.textContent).toContain('Wczytywanie wydatków');
  });

  it('renders item row placeholder blocks', () => {
    expect(el.querySelectorAll('.mt-8 .flex-col.gap-2 > .card').length).toBe(4);
    expect(el.querySelectorAll('.skeleton').length).toBeGreaterThan(0);
  });
});
