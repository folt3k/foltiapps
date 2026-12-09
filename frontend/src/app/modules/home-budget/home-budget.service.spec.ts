import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { TuiDay, TuiDayRange } from '@taiga-ui/cdk';
import { HomeBudgetCategory, HomeBudgetItem, HomeBudgetPeriod } from '@api';
import { HomeBudgetApiService } from './home-budget-api.service';
import { HomeBudgetService } from './home-budget.service';
import { HomeBudgetStore } from './home-budget.store';
import { UndoableRemoval, UndoRemoveService } from '../../shared/services/undo-remove.service';

function item(id: number, overrides: Partial<HomeBudgetItem> = {}): HomeBudgetItem {
  return {
    id,
    name: `Expense ${id}`,
    amount: 10,
    category: HomeBudgetCategory.FIXED_COSTS,
    spentOn: new Date('2026-11-16'),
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
  let undoRemove: { schedule: ReturnType<typeof vi.fn> };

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
    undoRemove = { schedule: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        { provide: HomeBudgetApiService, useValue: api },
        { provide: UndoRemoveService, useValue: undoRemove },
      ],
    });
    service = TestBed.inject(HomeBudgetService);
    store = TestBed.inject(HomeBudgetStore);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('init', () => {
    it('without periods does not load expenses and does not select a period', () => {
      let result: HomeBudgetItem[] | undefined;
      service.init().subscribe((e) => (result = e));
      expect(result).toEqual([]);
      expect(api.findItems).not.toHaveBeenCalled();
      expect(store.periods()).toEqual([]);
      expect(store.selectedPeriodId()).toBeNull();
      expect(store.items()).toEqual([]);
    });

    it('selects the period containing today', () => {
      api.findPeriods.mockReturnValue(of([PERIODS[2], PERIODS[0], PERIODS[1]]));
      api.findItems.mockReturnValue(of([item(1, { periodId: 3 })]));
      service.init().subscribe();
      expect(store.periods().map((e) => e.id)).toEqual([1, 2, 3]);
      expect(api.findItems).toHaveBeenCalledWith(3);
      expect(store.selectedPeriodId()).toBe(3);
      expect(store.items().map((e) => e.id)).toEqual([1]);
    });

    it('treats period boundaries as inclusive', () => {
      vi.setSystemTime(new Date(2026, 10, 14, 23));
      api.findPeriods.mockReturnValue(of(PERIODS));
      service.init().subscribe();
      expect(api.findItems).toHaveBeenCalledWith(2);

      vi.setSystemTime(new Date(2026, 9, 13, 0, 30));
      service.init().subscribe();
      expect(api.findItems).toHaveBeenLastCalledWith(2);
    });

    it('selects the last period when none contains today', () => {
      api.findPeriods.mockReturnValue(of([PERIODS[1], PERIODS[0]]));
      service.init().subscribe();
      expect(api.findItems).toHaveBeenCalledWith(2);
      expect(store.selectedPeriodId()).toBe(2);
    });

    it('propagates the periods loading error', () => {
      api.findPeriods.mockReturnValue(throwError(() => new Error('x')));
      let failed = false;
      service.init().subscribe({ error: () => (failed = true) });
      expect(failed).toBe(true);
      expect(api.findItems).not.toHaveBeenCalled();
    });

    it('propagates the expenses loading error and clears loading', () => {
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
    it('sets loading during the request and selects the period only after success', () => {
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

    it('keeps the previous period and its data on error', () => {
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

    it('moves to the previous and next period', () => {
      service.changePeriod(-1).subscribe();
      expect(api.findItems).toHaveBeenLastCalledWith(1);
      expect(store.selectedPeriodId()).toBe(1);
      service.changePeriod(1).subscribe();
      service.changePeriod(1).subscribe();
      expect(api.findItems).toHaveBeenLastCalledWith(3);
      expect(store.selectedPeriodId()).toBe(3);
    });

    it('does not go beyond the period range', () => {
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

    it('does nothing without a selected period', () => {
      store.selectPeriod(null);
      service.changePeriod(1).subscribe();
      expect(api.findItems).not.toHaveBeenCalled();
    });

    it('stays in the current period on error', () => {
      store.setItems([item(1, { periodId: 2 })]);
      api.findItems.mockReturnValue(throwError(() => new Error('x')));
      service.changePeriod(1).subscribe({ error: () => undefined });
      expect(store.selectedPeriodId()).toBe(2);
      expect(store.items().map((e) => e.id)).toEqual([1]);
    });
  });

  describe('addPeriod', () => {
    const range = new TuiDayRange(new TuiDay(2026, 11, 15), new TuiDay(2027, 0, 14));

    it('sends ISO dates, adds the period and switches to it', () => {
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

    it('adds a period earlier than existing ones in date order and selects it', () => {
      store.setPeriods([PERIODS[1], PERIODS[2]]);
      store.selectPeriod(3);
      api.addPeriod.mockReturnValue(of(PERIODS[0]));
      service.addPeriod(new TuiDayRange(new TuiDay(2026, 8, 13), new TuiDay(2026, 9, 12))).subscribe();
      expect(store.periods().map((e) => e.id)).toEqual([1, 2, 3]);
      expect(store.selectedPeriodId()).toBe(1);
      expect(store.hasPrevious()).toBe(false);
      expect(store.hasNext()).toBe(true);
    });

    it('the first period becomes selected when there were none before', () => {
      api.addPeriod.mockReturnValue(of(period(1, '2026-11-16', '2026-12-15')));
      service.addPeriod(new TuiDayRange(new TuiDay(2026, 10, 16), new TuiDay(2026, 11, 15))).subscribe();
      expect(store.periods().map((e) => e.id)).toEqual([1]);
      expect(store.selectedPeriodId()).toBe(1);
      expect(store.items()).toEqual([]);
    });

    it('does not change state before the server responds', () => {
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

    it('does not change periods or selection on error', () => {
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
    const dto = { name: 'Coffee', amount: 12.5, category: HomeBudgetCategory.ENTERTAINMENT };

    it('adds the expense to the selected period', () => {
      store.setPeriods(PERIODS);
      store.selectPeriod(2);
      api.addItem.mockReturnValue(of(item(5, { ...dto, periodId: 2 })));
      service.addItem(dto).subscribe();
      expect(api.addItem).toHaveBeenCalledWith(2, dto);
      expect(store.items().map((e) => e.id)).toEqual([5]);
    });

    it('does not send a request without a selected period', () => {
      let completed = false;
      service.addItem(dto).subscribe({ complete: () => (completed = true) });
      expect(completed).toBe(true);
      expect(api.addItem).not.toHaveBeenCalled();
    });

    it('adds a loading placeholder and replaces it with the saved expense', () => {
      store.setPeriods(PERIODS);
      store.selectPeriod(2);
      const response = new Subject<HomeBudgetItem>();
      api.addItem.mockReturnValue(response);
      service.addItem(dto).subscribe();
      expect(store.items()).toHaveLength(1);
      expect(store.items()[0]).toMatchObject({ ...dto, periodId: 2, loading: true });
      response.next(item(5, { ...dto, periodId: 2 }));
      response.complete();
      expect(store.items().map((e) => e.id)).toEqual([5]);
    });

    it('completes without propagating the error', () => {
      store.setPeriods(PERIODS);
      store.selectPeriod(2);
      api.addItem.mockReturnValue(throwError(() => new Error('x')));
      let failed = false;
      let completed = false;
      service.addItem(dto).subscribe({ error: () => (failed = true), complete: () => (completed = true) });
      expect(failed).toBe(false);
      expect(completed).toBe(true);
    });
  });

  describe('editItem', () => {
    it('updates the expense and clears loading', () => {
      store.setItems([item(1)]);
      const response = new Subject<HomeBudgetItem>();
      api.editItem.mockReturnValue(response);
      const dto = { name: 'Rent', amount: 1500, category: HomeBudgetCategory.FIXED_COSTS };
      service.editItem(1, dto).subscribe();
      expect(store.items()[0].loading).toBe(true);
      response.next(item(1, dto));
      response.complete();
      expect(api.editItem).toHaveBeenCalledWith(1, dto);
      expect(store.items()[0]).toMatchObject({ name: 'Rent', amount: 1500, loading: false });
    });

    it('clears loading on error without changing data', () => {
      store.setItems([item(1)]);
      api.editItem.mockReturnValue(throwError(() => new Error('x')));
      service
        .editItem(1, { name: 'Other', amount: 1, category: HomeBudgetCategory.FIXED_COSTS })
        .subscribe({ error: () => undefined });
      expect(store.items()[0]).toMatchObject({ name: 'Expense 1', loading: false });
    });
  });

  describe('removeItem', () => {
    function scheduledRemoval(): UndoableRemoval {
      return undoRemove.schedule.mock.calls[0][0] as UndoableRemoval;
    }

    beforeEach(() => {
      store.selectPeriod(1);
    });

    it('schedules an undoable removal with the item name', () => {
      store.setItems([item(1), item(2)]);
      service.removeItem(store.items()[0]);
      expect(undoRemove.schedule).toHaveBeenCalledTimes(1);
      expect(scheduledRemoval().message).toBe('Usunięto: Expense 1');
      expect(api.removeItem).not.toHaveBeenCalled();
    });

    it('hides the item from the store', () => {
      store.setItems([item(1), item(2)]);
      service.removeItem(store.items()[0]);
      scheduledRemoval().hide();
      expect(store.items().map((e) => e.id)).toEqual([2]);
    });

    it('restores the item at its original position', () => {
      store.setItems([item(1), item(2), item(3)]);
      service.removeItem({ ...store.items()[1], loading: true });
      scheduledRemoval().hide();
      scheduledRemoval().restore();
      expect(store.items().map((e) => e.id)).toEqual([1, 2, 3]);
      expect(store.items()[1].loading).toBe(false);
    });

    it('does not restore the item when another period is selected', () => {
      store.setItems([item(1), item(2)]);
      service.removeItem(store.items()[0]);
      scheduledRemoval().hide();
      store.selectPeriod(2);
      scheduledRemoval().restore();
      expect(store.items().map((e) => e.id)).toEqual([2]);
    });

    it('commits the removal through the api', () => {
      store.setItems([item(1), item(2)]);
      api.removeItem.mockReturnValue(of(undefined));
      service.removeItem(store.items()[0]);
      scheduledRemoval().commit().subscribe();
      expect(api.removeItem).toHaveBeenCalledWith(1);
      expect(store.items().map((e) => e.id)).toEqual([2]);
    });
  });
});
