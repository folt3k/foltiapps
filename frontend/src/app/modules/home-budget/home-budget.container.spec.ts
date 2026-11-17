import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTaiga } from '@taiga-ui/core';
import { Subject } from 'rxjs';
import { HomeBudgetItem } from '@api';
import { HomeBudgetContainer } from './home-budget.container';
import { HomeBudgetService } from './home-budget.service';
import { HomeBudgetStore } from './home-budget.store';

describe('HomeBudgetContainer', () => {
  let fixture: ComponentFixture<HomeBudgetContainer>;
  let store: HomeBudgetStore;
  let responses: Subject<HomeBudgetItem[]>[];
  let service: { loadItems: ReturnType<typeof vi.fn>; changeMonth: ReturnType<typeof vi.fn> };

  function alert(): HTMLElement | null {
    return fixture.nativeElement.querySelector('[role="alert"]');
  }

  beforeEach(async () => {
    responses = [];
    service = {
      loadItems: vi.fn(() => {
        const response = new Subject<HomeBudgetItem[]>();
        responses.push(response);
        return response;
      }),
      changeMonth: vi.fn(),
    };
    await TestBed.configureTestingModule({
      imports: [HomeBudgetContainer],
      providers: [provideTaiga(), { provide: HomeBudgetService, useValue: service }],
    }).compileComponents();

    store = TestBed.inject(HomeBudgetStore);
    fixture = TestBed.createComponent(HomeBudgetContainer);
    fixture.detectChanges();
  });

  it('ładuje wydatki przy starcie i oznacza store jako zainicjalizowany', async () => {
    expect(service.loadItems).toHaveBeenCalledTimes(1);
    expect(store.initialized()).toBe(false);
    expect(fixture.nativeElement.querySelector('fa-home-budget-table')).toBeNull();
    expect(fixture.nativeElement.querySelector('tui-loader')).not.toBeNull();
    expect(alert()).toBeNull();

    responses[0].next([]);
    await fixture.whenStable();

    expect(store.initialized()).toBe(true);
    expect(fixture.componentInstance.loadError()).toBe(false);
    expect(fixture.nativeElement.querySelector('fa-home-budget-month-switcher')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('fa-home-budget-table')).not.toBeNull();
  });

  it('po błędzie pokazuje komunikat z przyciskiem ponowienia zamiast tabeli', async () => {
    responses[0].error(new Error('x'));
    await fixture.whenStable();

    expect(fixture.componentInstance.loadError()).toBe(true);
    expect(store.initialized()).toBe(false);
    expect(alert()?.textContent).toContain('Nie udało się wczytać wydatków.');
    expect(alert()?.querySelector('button')?.textContent).toContain('Spróbuj ponownie');
    expect(fixture.nativeElement.querySelector('fa-home-budget-table')).toBeNull();
  });

  it('przycisk ponowienia ładuje wydatki ponownie i po sukcesie pokazuje tabelę', async () => {
    responses[0].error(new Error('x'));
    await fixture.whenStable();

    alert()!.querySelector('button')!.click();
    await fixture.whenStable();

    expect(service.loadItems).toHaveBeenCalledTimes(2);
    expect(fixture.componentInstance.loadError()).toBe(false);
    expect(alert()).toBeNull();

    responses[1].next([]);
    await fixture.whenStable();

    expect(store.initialized()).toBe(true);
    expect(fixture.nativeElement.querySelector('fa-home-budget-table')).not.toBeNull();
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
