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

  it('shows the period label, both buttons enabled and the add period button', () => {
    expect(el.querySelector('h2')?.textContent).toContain('13.10.2026 – 14.11.2026');
    expect(button('Poprzedni okres').disabled).toBe(false);
    expect(button('Następny okres').disabled).toBe(false);
    expect(el.querySelector('fa-home-budget-add-period')?.textContent).toContain(
      'Dodaj nowy okres wydatkowy',
    );
  });

  it('period heading has a fixed id and can receive focus programmatically', () => {
    const heading = el.querySelector('h2')!;
    expect(heading.id).toBe(HOME_BUDGET_PERIOD_HEADING_ID);
    expect(heading.getAttribute('tabindex')).toBe('-1');
  });

  it('disables the previous period button in the first period', async () => {
    store.selectPeriod(1);
    await fixture.whenStable();
    expect(button('Poprzedni okres').disabled).toBe(true);
    expect(button('Następny okres').disabled).toBe(false);
  });

  it('disables the next period button in the last period', async () => {
    store.selectPeriod(3);
    await fixture.whenStable();
    expect(button('Poprzedni okres').disabled).toBe(false);
    expect(button('Następny okres').disabled).toBe(true);
  });

  it('disables both buttons while loading', async () => {
    store.setLoading(true);
    await fixture.whenStable();
    expect(button('Poprzedni okres').disabled).toBe(true);
    expect(button('Następny okres').disabled).toBe(true);
  });

  it('calls changePeriod with the matching offset', () => {
    button('Poprzedni okres').click();
    expect(service.changePeriod).toHaveBeenCalledWith(-1);
    button('Następny okres').click();
    expect(service.changePeriod).toHaveBeenCalledWith(1);
  });

  it('shows a message on error and hides it on retry', async () => {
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
