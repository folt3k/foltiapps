import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTaiga } from '@taiga-ui/core';
import { Subject } from 'rxjs';
import { HomeBudgetItem } from '@api';
import { HomeBudgetContainer } from './home-budget.container';
import { HomeBudgetService } from './home-budget.service';
import { HomeBudgetStore } from './home-budget.store';

describe('HomeBudgetContainer', () => {
  let fixture: ComponentFixture<HomeBudgetContainer>;
  let el: HTMLElement;
  let store: HomeBudgetStore;
  let responses: Subject<HomeBudgetItem[]>[];
  let service: { init: ReturnType<typeof vi.fn>; changePeriod: ReturnType<typeof vi.fn> };

  function alert(): HTMLElement | null {
    return el.querySelector('[role="alert"]');
  }

  beforeEach(async () => {
    responses = [];
    service = {
      init: vi.fn(() => {
        const response = new Subject<HomeBudgetItem[]>();
        responses.push(response);
        return response;
      }),
      changePeriod: vi.fn(),
    };
    await TestBed.configureTestingModule({
      imports: [HomeBudgetContainer],
      providers: [provideTaiga(), { provide: HomeBudgetService, useValue: service }],
    }).compileComponents();

    store = TestBed.inject(HomeBudgetStore);
    fixture = TestBed.createComponent(HomeBudgetContainer);
    el = fixture.nativeElement;
    fixture.detectChanges();
  });

  it('initializes data on start and shows the skeleton until the response', () => {
    expect(service.init).toHaveBeenCalledTimes(1);
    expect(store.initialized()).toBe(false);
    expect(el.querySelector('fa-home-budget-data-desktop')).toBeNull();
    expect(el.querySelector('fa-home-budget-skeleton')).not.toBeNull();
    expect(el.querySelector('tui-loader')).toBeNull();
    expect(alert()).toBeNull();
  });

  it('hides the skeleton after the response', async () => {
    responses[0].next([]);
    await fixture.whenStable();

    expect(el.querySelector('fa-home-budget-skeleton')).toBeNull();
    expect(el.querySelector('[role="status"]')).toBeNull();
  });

  it('while loading a period shows the table skeleton instead of the table and keeps the filter', async () => {
    store.setPeriods([{ id: 1, startDate: '2026-10-13', endDate: '2026-11-14' }]);
    store.selectPeriod(1);
    responses[0].next([]);
    store.setLoading(true);
    await fixture.whenStable();

    expect(el.querySelector('fa-home-budget-data-desktop')).toBeNull();
    expect(el.querySelector('fa-home-budget-data-mobile')).toBeNull();
    expect(el.querySelector('fa-home-budget-table-skeleton')).not.toBeNull();
    expect(el.querySelector('fa-home-budget-table-skeleton [role="status"]')).not.toBeNull();
    expect(el.querySelector('fa-home-budget-filter')).not.toBeNull();
    expect(el.querySelector('fa-home-budget-period-switcher')).not.toBeNull();
    expect(el.querySelector('tui-loader')).toBeNull();

    store.setLoading(false);
    await fixture.whenStable();

    expect(el.querySelector('fa-home-budget-data-desktop')).not.toBeNull();
    expect(el.querySelector('fa-home-budget-data-mobile')).not.toBeNull();
    expect(el.querySelector('fa-home-budget-table-skeleton')).toBeNull();
  });

  it('without periods shows the empty state with the add period button', async () => {
    responses[0].next([]);
    await fixture.whenStable();

    expect(store.initialized()).toBe(true);
    expect(el.textContent).toContain('Nie masz jeszcze żadnego okresu wydatkowego.');
    expect(el.querySelector('fa-home-budget-add-period')?.textContent).toContain(
      'Dodaj nowy okres wydatkowy',
    );
    expect(el.querySelector('fa-home-budget-period-switcher')).toBeNull();
    expect(el.querySelector('fa-home-budget-data-desktop')).toBeNull();
    expect(el.querySelector('fa-home-budget-data-mobile')).toBeNull();
  });

  it('with periods shows the period switcher and the table', async () => {
    store.setPeriods([{ id: 1, startDate: '2026-10-13', endDate: '2026-11-14' }]);
    store.selectPeriod(1);
    responses[0].next([]);
    await fixture.whenStable();

    expect(el.querySelector('fa-home-budget-period-switcher')).not.toBeNull();
    expect(el.querySelector('fa-home-budget-data-desktop')).not.toBeNull();
    expect(el.textContent).not.toContain('Nie masz jeszcze żadnego okresu wydatkowego.');
  });

  it('renders the table above xl and the accordion below xl', async () => {
    store.setPeriods([{ id: 1, startDate: '2026-10-13', endDate: '2026-11-14' }]);
    store.selectPeriod(1);
    responses[0].next([]);
    await fixture.whenStable();

    const table = el.querySelector('fa-home-budget-data-desktop')!;
    const accordion = el.querySelector('fa-home-budget-data-mobile')!;
    expect(table.classList).toContain('hidden');
    expect(table.classList).toContain('xl:block');
    expect(accordion.classList).toContain('xl:hidden');
    expect(accordion.querySelectorAll('fa-home-budget-category-section').length).toBe(4);
    expect(el.querySelectorAll('fa-home-budget-filter').length).toBe(1);
    expect(el.querySelectorAll('fa-home-budget-period-switcher').length).toBe(1);
  });

  it('on error shows a message with a retry button instead of the table', async () => {
    responses[0].error(new Error('x'));
    await fixture.whenStable();

    expect(fixture.componentInstance.loadError()).toBe(true);
    expect(store.initialized()).toBe(false);
    expect(alert()?.textContent).toContain('Nie udało się wczytać wydatków.');
    expect(alert()?.querySelector('button')?.textContent).toContain('Spróbuj ponownie');
    expect(el.querySelector('fa-home-budget-data-desktop')).toBeNull();
    expect(el.querySelector('fa-home-budget-data-mobile')).toBeNull();
    expect(el.querySelector('fa-home-budget-skeleton')).toBeNull();
  });

  it('retry button initializes data again', async () => {
    responses[0].error(new Error('x'));
    await fixture.whenStable();

    alert()!.querySelector('button')!.click();
    await fixture.whenStable();

    expect(service.init).toHaveBeenCalledTimes(2);
    expect(fixture.componentInstance.loadError()).toBe(false);
    expect(alert()).toBeNull();
    expect(el.querySelector('fa-home-budget-skeleton')).not.toBeNull();

    responses[1].next([]);
    await fixture.whenStable();
    expect(store.initialized()).toBe(true);
  });

  it('another error shows the message again', async () => {
    responses[0].error(new Error('x'));
    await fixture.whenStable();
    fixture.componentInstance.load();
    responses[1].error(new Error('y'));
    await fixture.whenStable();

    expect(fixture.componentInstance.loadError()).toBe(true);
    expect(alert()).not.toBeNull();
  });
});
