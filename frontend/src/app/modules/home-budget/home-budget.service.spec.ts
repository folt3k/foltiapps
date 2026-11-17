import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { TuiMonth } from '@taiga-ui/cdk';
import { HomeBudgetCategory, HomeBudgetItem } from '@api';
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
    ...overrides,
  };
}

describe('HomeBudgetService', () => {
  let service: HomeBudgetService;
  let store: HomeBudgetStore;
  let api: {
    findItems: ReturnType<typeof vi.fn>;
    addItem: ReturnType<typeof vi.fn>;
    editItem: ReturnType<typeof vi.fn>;
    removeItem: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-16T12:00:00Z'));
    api = {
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

  describe('loadItems', () => {
    it('pobiera wydatki z numerem miesiąca liczonym od 1 i zapisuje je w store', () => {
      api.findItems.mockReturnValue(of([item(1)]));
      service.loadItems().subscribe();
      expect(api.findItems).toHaveBeenCalledWith(2026, 11);
      expect(store.items().map((e) => e.id)).toEqual([1]);
      expect(store.loading()).toBe(false);
    });

    it('ustawia loading na czas żądania i zdejmuje go po błędzie', () => {
      const response = new Subject<HomeBudgetItem[]>();
      api.findItems.mockReturnValue(response);
      service.loadItems().subscribe({ error: () => undefined });
      expect(store.loading()).toBe(true);
      response.error(new Error('x'));
      expect(store.loading()).toBe(false);
    });

    it('pobiera wskazany miesiąc i ustawia go w store dopiero po udanym pobraniu', () => {
      const response = new Subject<HomeBudgetItem[]>();
      api.findItems.mockReturnValue(response);
      service.loadItems(new TuiMonth(2026, 8)).subscribe();
      expect(api.findItems).toHaveBeenCalledWith(2026, 9);
      expect(store.month().monthSame(new TuiMonth(2026, 10))).toBe(true);
      response.next([item(3, { spentOn: '2026-09-10' })]);
      response.complete();
      expect(store.month().monthSame(new TuiMonth(2026, 8))).toBe(true);
      expect(store.items().map((e) => e.id)).toEqual([3]);
    });

    it('przy błędzie zostawia poprzedni miesiąc i jego dane', () => {
      store.setItems([item(1)]);
      api.findItems.mockReturnValue(throwError(() => new Error('x')));
      let failed = false;
      service.loadItems(new TuiMonth(2026, 8)).subscribe({ error: () => (failed = true) });
      expect(failed).toBe(true);
      expect(store.month().monthSame(new TuiMonth(2026, 10))).toBe(true);
      expect(store.items().map((e) => e.id)).toEqual([1]);
    });
  });

  describe('changeMonth', () => {
    it('przechodzi do poprzedniego miesiąca i ładuje jego wydatki', () => {
      service.changeMonth(-1).subscribe();
      expect(store.month().monthSame(new TuiMonth(2026, 9))).toBe(true);
      expect(api.findItems).toHaveBeenCalledWith(2026, 10);
      expect(store.isCurrentMonth()).toBe(false);
    });

    it('przy błędzie pobierania zostaje w poprzednim miesiącu z jego danymi', () => {
      store.setItems([item(1)]);
      api.findItems.mockReturnValue(throwError(() => new Error('x')));
      service.changeMonth(-1).subscribe({ error: () => undefined });
      expect(api.findItems).toHaveBeenCalledWith(2026, 10);
      expect(store.month().monthSame(new TuiMonth(2026, 10))).toBe(true);
      expect(store.isCurrentMonth()).toBe(true);
      expect(store.items().map((e) => e.id)).toEqual([1]);
      expect(store.loading()).toBe(false);
    });

    it('przechodzi przez granicę roku', () => {
      store.setMonth(new TuiMonth(2026, 0));
      service.changeMonth(-1).subscribe();
      expect(api.findItems).toHaveBeenCalledWith(2025, 12);
    });

    it('nie pozwala wyjść za bieżący miesiąc', () => {
      let completed = false;
      service.changeMonth(1).subscribe({ complete: () => (completed = true) });
      expect(completed).toBe(true);
      expect(store.month().monthSame(new TuiMonth(2026, 10))).toBe(true);
      expect(api.findItems).not.toHaveBeenCalled();
    });

    it('pozwala wrócić do bieżącego miesiąca', () => {
      store.setMonth(new TuiMonth(2026, 9));
      service.changeMonth(1).subscribe();
      expect(store.isCurrentMonth()).toBe(true);
      expect(api.findItems).toHaveBeenCalledWith(2026, 11);
    });

    it('nie pozwala przeskoczyć za bieżący miesiąc większym offsetem', () => {
      store.setMonth(new TuiMonth(2026, 9));
      service.changeMonth(2).subscribe();
      expect(store.month().monthSame(new TuiMonth(2026, 9))).toBe(true);
      expect(api.findItems).not.toHaveBeenCalled();
    });
  });

  describe('addItem', () => {
    const dto = { name: 'Kawa', amount: 12.5, category: HomeBudgetCategory.ENTERTAINMENT };

    it('dopisuje wydatek do widoku w bieżącym miesiącu', () => {
      api.addItem.mockReturnValue(of(item(5, dto)));
      service.addItem(dto).subscribe();
      expect(api.addItem).toHaveBeenCalledWith(dto);
      expect(store.items().map((e) => e.id)).toEqual([5]);
    });

    it('nie dopisuje wydatku do widoku poprzedniego miesiąca', () => {
      store.setMonth(new TuiMonth(2026, 9));
      api.addItem.mockReturnValue(of(item(5, dto)));
      service.addItem(dto).subscribe();
      expect(store.items()).toEqual([]);
    });

    it('nie dopisuje wydatku, którego data należy do innego miesiąca niż widok', () => {
      api.addItem.mockReturnValue(of(item(5, { ...dto, spentOn: '2026-12-01' })));
      service.addItem(dto).subscribe();
      expect(store.items()).toEqual([]);
    });

    it('dopisuje wydatek do widoku miesiąca zgodnego z datą wydatku', () => {
      store.setMonth(new TuiMonth(2026, 11));
      api.addItem.mockReturnValue(of(item(5, { ...dto, spentOn: '2026-12-01' })));
      service.addItem(dto).subscribe();
      expect(store.items().map((e) => e.id)).toEqual([5]);
    });

    it('nie zmienia widoku po błędzie', () => {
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

  describe('moveItem', () => {
    it('wysyła edycję z nową kategorią i przenosi wydatek do innej kolumny', () => {
      const source = item(1, { name: 'Kino', amount: 30 });
      store.setItems([source]);
      api.editItem.mockReturnValue(of({ ...source, category: HomeBudgetCategory.CULTURE_DEVELOPMENT }));
      service.moveItem(source, HomeBudgetCategory.CULTURE_DEVELOPMENT).subscribe();
      expect(api.editItem).toHaveBeenCalledWith(1, {
        name: 'Kino',
        amount: 30,
        category: HomeBudgetCategory.CULTURE_DEVELOPMENT,
      });
      expect(store.columns()[0].items).toEqual([]);
      expect(store.columns()[2].items.map((e) => e.id)).toEqual([1]);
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
