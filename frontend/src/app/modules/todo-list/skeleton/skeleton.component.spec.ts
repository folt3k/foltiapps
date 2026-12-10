import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TodoListSkeletonComponent } from './skeleton.component';

describe('TodoListSkeletonComponent', () => {
  let fixture: ComponentFixture<TodoListSkeletonComponent>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TodoListSkeletonComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TodoListSkeletonComponent);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('renders a labelled status region', () => {
    const region = el.querySelector('fa-skeleton-region');
    expect(region?.getAttribute('role')).toBe('status');
    expect(region?.textContent).toContain('Wczytywanie zadań');
  });

  it('renders section placeholder blocks', () => {
    expect(el.querySelectorAll('.grid > .card').length).toBe(3);
    expect(el.querySelectorAll('.skeleton').length).toBeGreaterThan(0);
  });
});
