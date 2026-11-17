import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTaiga } from '@taiga-ui/core';
import { of, throwError } from 'rxjs';
import { HomeBudgetService } from '../home-budget.service';
import { HomeBudgetStore } from '../home-budget.store';
import { HOME_BUDGET_PERIOD_HEADING_ID } from '../home-budget.models';
import { HomeBudgetPeriodSwitcherComponent } from './period-switcher.component';

describe('HomeBudgetPeriodSwitcherComponent', () => {
  let fixture: ComponentFixture<HomeBudgetPeriodSwitcherComponent>;
  let el: HTMLElement;
  let store: HomeBudgetStore;
  let service: { changePeriod: ReturnType<typeof vi.fn> };

  function button(label: string): HTMLButtonElement {
    return Array.from(el.querySelectorAll('button')).find((e) => e.textContent?.includes(label))!;
  }

  beforeEach(async () => {
    service = { changePeriod: vi.fn(() => of([])) };
    await TestBed.configureTestingModule({
      imports: [HomeBudgetPeriodSwitcherComponent],
      providers: [provideTaiga(), { provide: HomeBudgetService, useValue: service }],
    }).compileComponents();

    store = TestBed.inject(HomeBudgetStore);
    store.setPeriods([
      { id: 1, startDate: '2026-09-13', endDate: '2026-10-12' },
      { id: 2, startDate: '2026-10-13', endDate: '2026-11-14' },
      { id: 3, startDate: '2026-11-15', endDate: '2026-12-14' },
    ]);
    store.selectPeriod(2);
    fixture = TestBed.createComponent(HomeBudgetPeriodSwitcherComponent);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('pokazuje etykietę okresu, oba przyciski aktywne i przycisk dodania okresu', () => {
    expect(el.querySelector('h2')?.textContent).toContain('13.10.2026 – 14.11.2026');
    expect(button('Poprzedni okres').disabled).toBe(false);
    expect(button('Następny okres').disabled).toBe(false);
    expect(el.querySelector('fa-home-budget-add-period')?.textContent).toContain(
      'Dodaj nowy okres wydatkowy',
    );
  });

  it('nagłówek okresu ma stały identyfikator i może przyjąć fokus programowo', () => {
    const heading = el.querySelector('h2')!;
    expect(heading.id).toBe(HOME_BUDGET_PERIOD_HEADING_ID);
    expect(heading.getAttribute('tabindex')).toBe('-1');
  });

  it('blokuje przycisk poprzedniego okresu w pierwszym okresie', async () => {
    store.selectPeriod(1);
    await fixture.whenStable();
    expect(button('Poprzedni okres').disabled).toBe(true);
    expect(button('Następny okres').disabled).toBe(false);
  });

  it('blokuje przycisk następnego okresu w ostatnim okresie', async () => {
    store.selectPeriod(3);
    await fixture.whenStable();
    expect(button('Poprzedni okres').disabled).toBe(false);
    expect(button('Następny okres').disabled).toBe(true);
  });

  it('blokuje oba przyciski podczas ładowania', async () => {
    store.setLoading(true);
    await fixture.whenStable();
    expect(button('Poprzedni okres').disabled).toBe(true);
    expect(button('Następny okres').disabled).toBe(true);
  });

  it('wywołuje changePeriod z odpowiednim offsetem', () => {
    button('Poprzedni okres').click();
    expect(service.changePeriod).toHaveBeenCalledWith(-1);
    button('Następny okres').click();
    expect(service.changePeriod).toHaveBeenCalledWith(1);
  });

  it('pokazuje komunikat po błędzie i chowa go przy kolejnej próbie', async () => {
    service.changePeriod.mockReturnValueOnce(throwError(() => new Error('x')));
    button('Następny okres').click();
    await fixture.whenStable();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain(
      'Nie udało się wczytać wybranego okresu.',
    );

    button('Następny okres').click();
    await fixture.whenStable();
    expect(el.querySelector('[role="alert"]')).toBeNull();
  });
});
