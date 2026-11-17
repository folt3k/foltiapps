import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { TuiDay, TuiDayRange } from '@taiga-ui/cdk';
import { HomeBudgetCategory, HomeBudgetItem, HomeBudgetPeriod } from '@api';
import { HomeBudgetApiService } from './home-budget-api.service';
import { HomeBudgetService } from './home-budget.service';
import { HomeBudgetStore } from './home-budget.store';

function item(id: number, overrides: Partial<HomeBudgetItem> = {}): HomeBudgetItem {
  return {
    id,
    name: `Wydatek ${id}`,
    amount: 10,
    category: HomeBudgetCategory.FIXED_COSTS,
    spentOn: '2026-11-16',
    periodId: 1,
    ...overrides,
  };
}

function period(id: number, startDate: string, endDate: string): HomeBudgetPeriod {
  return { id, startDate, endDate };
}

const PERIODS = [
  period(1, '2026-09-13', '2026-10-12'),
  period(2, '2026-10-13', '2026-11-14'),
  period(3, '2026-11-15', '2026-12-14'),
];

describe('HomeBudgetService', () => {
  let service: HomeBudgetService;
  let store: HomeBudgetStore;
  let api: {
    findPeriods: ReturnType<typeof vi.fn>;
    addPeriod: ReturnType<typeof vi.fn>;
    findItems: ReturnType<typeof vi.fn>;
    addItem: ReturnType<typeof vi.fn>;
    editItem: ReturnType<typeof vi.fn>;
    removeItem: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 10, 16, 12));
    api = {
      findPeriods: vi.fn(() => of([])),
      addPeriod: vi.fn(),
      findItems: vi.fn(() => of([])),
      addItem: vi.fn(),
      editItem: vi.fn(),
      removeItem: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [{ provide: HomeBudgetApiService, useValue: api }],
    });
    service = TestBed.inject(HomeBudgetService);
    store = TestBed.inject(HomeBudgetStore);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('init', () => {
    it('bez okresów nie pobiera wydatków i nie wybiera okresu', () => {
      let result: HomeBudgetItem[] | undefined;
      service.init().subscribe((e) => (result = e));
      expect(result).toEqual([]);
      expect(api.findItems).not.toHaveBeenCalled();
      expect(store.periods()).toEqual([]);
      expect(store.selectedPeriodId()).toBeNull();
      expect(store.items()).toEqual([]);
    });

    it('wybiera okres obejmujący dzisiejszy dzień', () => {
      api.findPeriods.mockReturnValue(of([PERIODS[2], PERIODS[0], PERIODS[1]]));
      api.findItems.mockReturnValue(of([item(1, { periodId: 3 })]));
      service.init().subscribe();
      expect(store.periods().map((e) => e.id)).toEqual([1, 2, 3]);
      expect(api.findItems).toHaveBeenCalledWith(3);
      expect(store.selectedPeriodId()).toBe(3);
      expect(store.items().map((e) => e.id)).toEqual([1]);
    });

    it('traktuje granice okresu włącznie', () => {
      vi.setSystemTime(new Date(2026, 10, 14, 23));
      api.findPeriods.mockReturnValue(of(PERIODS));
      service.init().subscribe();
      expect(api.findItems).toHaveBeenCalledWith(2);

      vi.setSystemTime(new Date(2026, 9, 13, 0, 30));
      service.init().subscribe();
      expect(api.findItems).toHaveBeenLastCalledWith(2);
    });

    it('wybiera ostatni okres, gdy żaden nie obejmuje dzisiejszego dnia', () => {
      api.findPeriods.mockReturnValue(of([PERIODS[1], PERIODS[0]]));
      service.init().subscribe();
      expect(api.findItems).toHaveBeenCalledWith(2);
      expect(store.selectedPeriodId()).toBe(2);
    });

    it('przekazuje błąd pobierania okresów', () => {
      api.findPeriods.mockReturnValue(throwError(() => new Error('x')));
      let failed = false;
      service.init().subscribe({ error: () => (failed = true) });
      expect(failed).toBe(true);
      expect(api.findItems).not.toHaveBeenCalled();
    });

    it('przekazuje błąd pobierania wydatków i zdejmuje loading', () => {
      api.findPeriods.mockReturnValue(of(PERIODS));
      api.findItems.mockReturnValue(throwError(() => new Error('x')));
      let failed = false;
      service.init().subscribe({ error: () => (failed = true) });
      expect(failed).toBe(true);
      expect(store.loading()).toBe(false);
      expect(store.selectedPeriodId()).toBeNull();
    });
  });

  describe('loadItems', () => {
    it('ustawia loading na czas żądania i wybiera okres dopiero po sukcesie', () => {
      store.setPeriods(PERIODS);
      store.selectPeriod(1);
      const response = new Subject<HomeBudgetItem[]>();
      api.findItems.mockReturnValue(response);
      service.loadItems(2).subscribe();
      expect(store.loading()).toBe(true);
      expect(store.selectedPeriodId()).toBe(1);
      response.next([item(5, { periodId: 2 })]);
      response.complete();
      expect(store.loading()).toBe(false);
      expect(store.selectedPeriodId()).toBe(2);
      expect(store.items().map((e) => e.id)).toEqual([5]);
    });

    it('przy błędzie zostawia poprzedni okres i jego dane', () => {
      store.setPeriods(PERIODS);
      store.selectPeriod(1);
      store.setItems([item(1)]);
      api.findItems.mockReturnValue(throwError(() => new Error('x')));
      service.loadItems(2).subscribe({ error: () => undefined });
      expect(store.selectedPeriodId()).toBe(1);
      expect(store.items().map((e) => e.id)).toEqual([1]);
      expect(store.loading()).toBe(false);
    });
  });

  describe('changePeriod', () => {
    beforeEach(() => {
      store.setPeriods(PERIODS);
      store.selectPeriod(2);
    });

    it('przechodzi do poprzedniego i następnego okresu', () => {
      service.changePeriod(-1).subscribe();
      expect(api.findItems).toHaveBeenLastCalledWith(1);
      expect(store.selectedPeriodId()).toBe(1);
      service.changePeriod(1).subscribe();
      service.changePeriod(1).subscribe();
      expect(api.findItems).toHaveBeenLastCalledWith(3);
      expect(store.selectedPeriodId()).toBe(3);
    });

    it('nie wychodzi poza zakres okresów', () => {
      store.selectPeriod(1);
      let completed = false;
      service.changePeriod(-1).subscribe({ complete: () => (completed = true) });
      expect(completed).toBe(true);
      store.selectPeriod(3);
      service.changePeriod(1).subscribe();
      service.changePeriod(5).subscribe();
      expect(api.findItems).not.toHaveBeenCalled();
      expect(store.selectedPeriodId()).toBe(3);
    });

    it('nic nie robi bez wybranego okresu', () => {
      store.selectPeriod(null);
      service.changePeriod(1).subscribe();
      expect(api.findItems).not.toHaveBeenCalled();
    });

    it('przy błędzie zostaje w bieżącym okresie', () => {
      store.setItems([item(1, { periodId: 2 })]);
      api.findItems.mockReturnValue(throwError(() => new Error('x')));
      service.changePeriod(1).subscribe({ error: () => undefined });
      expect(store.selectedPeriodId()).toBe(2);
      expect(store.items().map((e) => e.id)).toEqual([1]);
    });
  });

  describe('addPeriod', () => {
    const range = new TuiDayRange(new TuiDay(2026, 11, 15), new TuiDay(2027, 0, 14));

    it('wysyła daty w formacie ISO, dodaje okres i przełącza na niego', () => {
      store.setPeriods(PERIODS);
      store.selectPeriod(3);
      store.setItems([item(1, { periodId: 3 })]);
      const created = period(4, '2026-12-15', '2027-01-14');
      api.addPeriod.mockReturnValue(of(created));
      let result: HomeBudgetPeriod | undefined;
      service.addPeriod(range).subscribe((e) => (result = e));
      expect(api.addPeriod).toHaveBeenCalledWith({ startDate: '2026-12-15', endDate: '2027-01-14' });
      expect(result).toEqual(created);
      expect(store.periods().map((e) => e.id)).toEqual([1, 2, 3, 4]);
      expect(store.selectedPeriodId()).toBe(4);
      expect(store.items()).toEqual([]);
      expect(api.findItems).not.toHaveBeenCalled();
      expect(store.loading()).toBe(false);
    });

    it('dodaje okres wcześniejszy niż istniejące w kolejności dat i wybiera go', () => {
      store.setPeriods([PERIODS[1], PERIODS[2]]);
      store.selectPeriod(3);
      api.addPeriod.mockReturnValue(of(PERIODS[0]));
      service.addPeriod(new TuiDayRange(new TuiDay(2026, 8, 13), new TuiDay(2026, 9, 12))).subscribe();
      expect(store.periods().map((e) => e.id)).toEqual([1, 2, 3]);
      expect(store.selectedPeriodId()).toBe(1);
      expect(store.hasPrevious()).toBe(false);
      expect(store.hasNext()).toBe(true);
    });

    it('pierwszy okres staje się wybranym, gdy wcześniej nie było żadnego', () => {
      api.addPeriod.mockReturnValue(of(period(1, '2026-11-16', '2026-12-15')));
      service.addPeriod(new TuiDayRange(new TuiDay(2026, 10, 16), new TuiDay(2026, 11, 15))).subscribe();
      expect(store.periods().map((e) => e.id)).toEqual([1]);
      expect(store.selectedPeriodId()).toBe(1);
      expect(store.items()).toEqual([]);
    });

    it('nie zmienia stanu przed odpowiedzią serwera', () => {
      store.setPeriods(PERIODS);
      store.selectPeriod(3);
      const response = new Subject<HomeBudgetPeriod>();
      api.addPeriod.mockReturnValue(response);
      service.addPeriod(range).subscribe();
      expect(store.periods().length).toBe(3);
      expect(store.selectedPeriodId()).toBe(3);
      response.next(period(4, '2026-12-15', '2027-01-14'));
      expect(store.selectedPeriodId()).toBe(4);
    });

    it('przy błędzie nie zmienia okresów ani wyboru', () => {
      store.setPeriods(PERIODS);
      store.selectPeriod(3);
      api.addPeriod.mockReturnValue(throwError(() => new Error('x')));
      let failed = false;
      service.addPeriod(range).subscribe({ error: () => (failed = true) });
      expect(failed).toBe(true);
      expect(store.periods().length).toBe(3);
      expect(store.selectedPeriodId()).toBe(3);
      expect(api.findItems).not.toHaveBeenCalled();
    });
  });

  describe('addItem', () => {
    const dto = { name: 'Kawa', amount: 12.5, category: HomeBudgetCategory.ENTERTAINMENT };

    it('dodaje wydatek do wybranego okresu', () => {
      store.setPeriods(PERIODS);
      store.selectPeriod(2);
      api.addItem.mockReturnValue(of(item(5, { ...dto, periodId: 2 })));
      service.addItem(dto).subscribe();
      expect(api.addItem).toHaveBeenCalledWith(2, dto);
      expect(store.items().map((e) => e.id)).toEqual([5]);
    });

    it('nie wysyła żądania bez wybranego okresu', () => {
      let completed = false;
      service.addItem(dto).subscribe({ complete: () => (completed = true) });
      expect(completed).toBe(true);
      expect(api.addItem).not.toHaveBeenCalled();
    });

    it('nie dopisuje wydatku, gdy w międzyczasie zmieniono okres', () => {
      store.setPeriods(PERIODS);
      store.selectPeriod(2);
      const response = new Subject<HomeBudgetItem>();
      api.addItem.mockReturnValue(response);
      service.addItem(dto).subscribe();
      store.selectPeriod(3);
      response.next(item(5, { ...dto, periodId: 2 }));
      response.complete();
      expect(store.items()).toEqual([]);
    });

    it('nie zmienia widoku po błędzie', () => {
      store.setPeriods(PERIODS);
      store.selectPeriod(2);
      api.addItem.mockReturnValue(throwError(() => new Error('x')));
      service.addItem(dto).subscribe({ error: () => undefined });
      expect(store.items()).toEqual([]);
    });
  });

  describe('editItem', () => {
    it('aktualizuje wydatek i zdejmuje loading', () => {
      store.setItems([item(1)]);
      const response = new Subject<HomeBudgetItem>();
      api.editItem.mockReturnValue(response);
      const dto = { name: 'Czynsz', amount: 1500, category: HomeBudgetCategory.FIXED_COSTS };
      service.editItem(1, dto).subscribe();
      expect(store.items()[0].loading).toBe(true);
      response.next(item(1, dto));
      response.complete();
      expect(api.editItem).toHaveBeenCalledWith(1, dto);
      expect(store.items()[0]).toMatchObject({ name: 'Czynsz', amount: 1500, loading: false });
    });

    it('zdejmuje loading po błędzie bez zmiany danych', () => {
      store.setItems([item(1)]);
      api.editItem.mockReturnValue(throwError(() => new Error('x')));
      service
        .editItem(1, { name: 'Inne', amount: 1, category: HomeBudgetCategory.FIXED_COSTS })
        .subscribe({ error: () => undefined });
      expect(store.items()[0]).toMatchObject({ name: 'Wydatek 1', loading: false });
    });
  });

  describe('removeItem', () => {
    it('usuwa wydatek ze store', () => {
      store.setItems([item(1), item(2)]);
      api.removeItem.mockReturnValue(of(undefined));
      service.removeItem(1).subscribe();
      expect(api.removeItem).toHaveBeenCalledWith(1);
      expect(store.items().map((e) => e.id)).toEqual([2]);
    });

    it('zostawia wydatek i zdejmuje loading po błędzie', () => {
      store.setItems([item(1)]);
      api.removeItem.mockReturnValue(throwError(() => new Error('x')));
      service.removeItem(1).subscribe({ error: () => undefined });
      expect(store.items()[0]).toMatchObject({ id: 1, loading: false });
    });
  });
});
