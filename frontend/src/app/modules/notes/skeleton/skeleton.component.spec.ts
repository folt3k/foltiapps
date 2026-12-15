import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NotesSkeletonComponent } from './skeleton.component';

describe('NotesSkeletonComponent', () => {
  let fixture: ComponentFixture<NotesSkeletonComponent>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NotesSkeletonComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(NotesSkeletonComponent);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('renders a labelled status region', () => {
    const region = el.querySelector('fa-skeleton-region');
    expect(region?.getAttribute('role')).toBe('status');
    expect(region?.textContent).toContain('Wczytywanie notatek');
  });

  it('renders note card placeholders', () => {
    expect(el.querySelectorAll('.grid > div').length).toBe(4);
    expect(el.querySelectorAll('.skeleton').length).toBeGreaterThan(0);
  });

  it('uses a single column grid on phones', () => {
    const grid = el.querySelector('.grid')!;
    expect(grid.classList).toContain('grid-cols-1');
    expect(grid.classList).toContain('sm:grid-cols-2');
  });
});
