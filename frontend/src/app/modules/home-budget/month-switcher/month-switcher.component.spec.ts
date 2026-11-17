import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTaiga } from '@taiga-ui/core';
import { TuiMonth } from '@taiga-ui/cdk';
import { of } from 'rxjs';
import { HomeBudgetService } from '../home-budget.service';
import { HomeBudgetStore } from '../home-budget.store';
import { HomeBudgetMonthSwitcherComponent } from './month-switcher.component';

describe('HomeBudgetMonthSwitcherComponent', () => {
  let fixture: ComponentFixture<HomeBudgetMonthSwitcherComponent>;
  let store: HomeBudgetStore;
  let service: { changeMonth: ReturnType<typeof vi.fn> };

  function buttons(): HTMLButtonElement[] {
    return Array.from(fixture.nativeElement.querySelectorAll('button'));
  }

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-16T12:00:00Z'));
    service = { changeMonth: vi.fn(() => of([])) };
    await TestBed.configureTestingModule({
      imports: [HomeBudgetMonthSwitcherComponent],
      providers: [provideTaiga(), { provide: HomeBudgetService, useValue: service }],
    }).compileComponents();

    store = TestBed.inject(HomeBudgetStore);
    fixture = TestBed.createComponent(HomeBudgetMonthSwitcherComponent);
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('pokazuje etykietę miesiąca i blokuje przejście dalej w bieżącym miesiącu', () => {
    expect(fixture.nativeElement.querySelector('h2').textContent).toContain('Listopad 2026');
    const [prev, next] = buttons();
    expect(prev.disabled).toBe(false);
    expect(next.disabled).toBe(true);
  });

  it('odblokowuje przejście dalej w poprzednim miesiącu', async () => {
    store.setMonth(new TuiMonth(2026, 9));
    await fixture.whenStable();
    const [, next] = buttons();
    expect(next.disabled).toBe(false);
    expect(fixture.nativeElement.querySelector('h2').textContent).toContain('Październik 2026');
  });

  it('blokuje oba przyciski podczas ładowania', async () => {
    store.setLoading(true);
    await fixture.whenStable();
    expect(buttons().every((e) => e.disabled)).toBe(true);
  });

  it('wywołuje changeMonth z odpowiednim offsetem', async () => {
    store.setMonth(new TuiMonth(2026, 9));
    await fixture.whenStable();
    const [prev, next] = buttons();
    prev.click();
    expect(service.changeMonth).toHaveBeenCalledWith(-1);
    next.click();
    expect(service.changeMonth).toHaveBeenCalledWith(1);
  });
});
