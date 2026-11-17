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

  it('inicjalizuje dane przy starcie i pokazuje loader do czasu odpowiedzi', () => {
    expect(service.init).toHaveBeenCalledTimes(1);
    expect(store.initialized()).toBe(false);
    expect(el.querySelector('fa-home-budget-table')).toBeNull();
    expect(el.querySelector('tui-loader')).not.toBeNull();
    expect(alert()).toBeNull();
  });

  it('bez okresów pokazuje pusty stan z przyciskiem dodania okresu', async () => {
    responses[0].next([]);
    await fixture.whenStable();

    expect(store.initialized()).toBe(true);
    expect(el.textContent).toContain('Nie masz jeszcze żadnego okresu wydatkowego.');
    expect(el.querySelector('fa-home-budget-add-period')?.textContent).toContain(
      'Dodaj nowy okres wydatkowy',
    );
    expect(el.querySelector('fa-home-budget-period-switcher')).toBeNull();
    expect(el.querySelector('fa-home-budget-table')).toBeNull();
  });

  it('z okresami pokazuje przełącznik okresów i tabelę', async () => {
    store.setPeriods([{ id: 1, startDate: '2026-10-13', endDate: '2026-11-14' }]);
    store.selectPeriod(1);
    responses[0].next([]);
    await fixture.whenStable();

    expect(el.querySelector('fa-home-budget-period-switcher')).not.toBeNull();
    expect(el.querySelector('fa-home-budget-table')).not.toBeNull();
    expect(el.textContent).not.toContain('Nie masz jeszcze żadnego okresu wydatkowego.');
  });

  it('po błędzie pokazuje komunikat z przyciskiem ponowienia zamiast tabeli', async () => {
    responses[0].error(new Error('x'));
    await fixture.whenStable();

    expect(fixture.componentInstance.loadError()).toBe(true);
    expect(store.initialized()).toBe(false);
    expect(alert()?.textContent).toContain('Nie udało się wczytać wydatków.');
    expect(alert()?.querySelector('button')?.textContent).toContain('Spróbuj ponownie');
    expect(el.querySelector('fa-home-budget-table')).toBeNull();
  });

  it('przycisk ponowienia inicjalizuje dane ponownie', async () => {
    responses[0].error(new Error('x'));
    await fixture.whenStable();

    alert()!.querySelector('button')!.click();
    await fixture.whenStable();

    expect(service.init).toHaveBeenCalledTimes(2);
    expect(fixture.componentInstance.loadError()).toBe(false);
    expect(alert()).toBeNull();

    responses[1].next([]);
    await fixture.whenStable();
    expect(store.initialized()).toBe(true);
  });

  it('ponowny błąd znowu pokazuje komunikat', async () => {
    responses[0].error(new Error('x'));
    await fixture.whenStable();
    fixture.componentInstance.load();
    responses[1].error(new Error('y'));
    await fixture.whenStable();

    expect(fixture.componentInstance.loadError()).toBe(true);
    expect(alert()).not.toBeNull();
  });
});
