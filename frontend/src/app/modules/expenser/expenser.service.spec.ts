import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { ExpenserItem } from '@api';
import { ExpenserApiService } from './expenser-api.service';
import { ExpenserService } from './expenser.service';
import { ExpenserStore } from './expenser.store';
import { UndoRemoveService } from '../../shared/services/undo-remove.service';
import { ToastService } from '../../shared/services/toast.service';
import { UndoToastData } from '../../shared/components/undo-toast/undo-toast.component';

const item = (id: number, overrides: Partial<ExpenserItem> = {}): ExpenserItem => ({
  id,
  name: `Expense ${id}`,
  value: 10,
  done: false,
  ...overrides,
});

describe('ExpenserService', () => {
  let service: ExpenserService;
  let store: ExpenserStore;
  let api: { removeAllItems: ReturnType<typeof vi.fn> };
  let undoRemove: { schedule: ReturnType<typeof vi.fn>; flush: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    api = { removeAllItems: vi.fn(() => of(undefined)) };
    undoRemove = { schedule: vi.fn(), flush: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        { provide: ExpenserApiService, useValue: api },
        { provide: UndoRemoveService, useValue: undoRemove },
      ],
    });
    service = TestBed.inject(ExpenserService);
    store = TestBed.inject(ExpenserStore);
    store.setItems([item(1), item(2, { done: true })]);
    store.setBudget(500);
  });

  describe('removeAllItems', () => {
    it('flushes the pending single item removal before calling the api', () => {
      const order: string[] = [];
      undoRemove.flush.mockImplementation(() => order.push('flush'));
      api.removeAllItems.mockImplementation(() => {
        order.push('api');
        return of(undefined);
      });

      service.removeAllItems().subscribe();

      expect(undoRemove.flush).toHaveBeenCalledTimes(1);
      expect(order).toEqual(['flush', 'api']);
    });

    it('does not clear the items until subscribed', () => {
      service.removeAllItems();
      expect(store.items().length).toBe(2);
    });

    it('clears the items after the api succeeds', () => {
      const response = new Subject<void>();
      api.removeAllItems.mockReturnValue(response);

      service.removeAllItems().subscribe();

      expect(api.removeAllItems).toHaveBeenCalledTimes(1);
      expect(store.items().length).toBe(2);

      response.next();
      response.complete();

      expect(store.items()).toEqual([]);
      expect(store.itemsTotalValue()).toBe(0);
    });

    it('keeps the budget untouched', () => {
      service.removeAllItems().subscribe();

      expect(store.budget()).toBe(500);
      expect(store.remainingBudget()).toBe(500);
    });

    it('keeps the items when the api fails', () => {
      api.removeAllItems.mockReturnValue(throwError(() => new Error('fail')));
      const error = vi.fn();

      service.removeAllItems().subscribe({ error });

      expect(error).toHaveBeenCalled();
      expect(store.items().map((e) => e.id)).toEqual([1, 2]);
    });
  });

  describe('removeAllItems with a pending single item removal', () => {
    let realService: ExpenserService;
    let realStore: ExpenserStore;
    let realApi: { removeAllItems: ReturnType<typeof vi.fn>; removeItem: ReturnType<typeof vi.fn> };
    let toast: { open: ReturnType<typeof vi.fn>; close: ReturnType<typeof vi.fn> };

    beforeEach(() => {
      vi.useFakeTimers();
      realApi = {
        removeAllItems: vi.fn(() => of(undefined)),
        removeItem: vi.fn(() => of(undefined)),
      };
      toast = { open: vi.fn(), close: vi.fn() };
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [
          { provide: ExpenserApiService, useValue: realApi },
          { provide: ToastService, useValue: toast },
        ],
      });
      realService = TestBed.inject(ExpenserService);
      realStore = TestBed.inject(ExpenserStore);
      realStore.setItems([item(1), item(2)]);
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    const undoData = (): UndoToastData => toast.open.mock.calls[0][1].data;

    it('commits the pending removal immediately', () => {
      realService.removeItem({ ...item(1), loading: false });
      expect(realApi.removeItem).not.toHaveBeenCalled();

      realService.removeAllItems().subscribe();

      expect(realApi.removeItem).toHaveBeenCalledWith(1);
      expect(realApi.removeAllItems).toHaveBeenCalledTimes(1);
      expect(realStore.items()).toEqual([]);
    });

    it('does not restore the removed item when undo is clicked after clearing', () => {
      realService.removeItem({ ...item(1), loading: false });
      realService.removeAllItems().subscribe();

      undoData().undo();

      expect(realStore.items()).toEqual([]);
    });

    it('does not commit the removal again when the undo timer elapses', () => {
      realService.removeItem({ ...item(1), loading: false });
      realService.removeAllItems().subscribe();

      vi.advanceTimersByTime(10000);

      expect(realApi.removeItem).toHaveBeenCalledTimes(1);
      expect(realStore.items()).toEqual([]);
    });
  });
});
