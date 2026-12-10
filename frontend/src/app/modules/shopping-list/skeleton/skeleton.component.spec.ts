import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ShoppingListSkeletonComponent } from './skeleton.component';

describe('ShoppingListSkeletonComponent', () => {
  let fixture: ComponentFixture<ShoppingListSkeletonComponent>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ShoppingListSkeletonComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ShoppingListSkeletonComponent);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('renders a labelled status region', () => {
    const region = el.querySelector('fa-skeleton-region');
    expect(region?.getAttribute('role')).toBe('status');
    expect(region?.textContent).toContain('Wczytywanie listy zakupów');
  });

  it('renders item row placeholder blocks', () => {
    expect(el.querySelectorAll('.mt-8 > .card').length).toBe(6);
    expect(el.querySelectorAll('.skeleton').length).toBeGreaterThan(0);
  });
});
