import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTaiga } from '@taiga-ui/core';
import { config, of, throwError } from 'rxjs';
import { HomeBudgetCategory } from '@api';
import { HomeBudgetService } from '../../../home-budget.service';
import { UiHomeBudgetItem } from '../../../home-budget.store';
import { HomeBudgetEditItemComponent } from './edit-item.component';

describe('HomeBudgetEditItemComponent', () => {
  let component: HomeBudgetEditItemComponent;
  let fixture: ComponentFixture<HomeBudgetEditItemComponent>;
  let service: { editItem: ReturnType<typeof vi.fn> };
  const item: UiHomeBudgetItem = {
    id: 7,
    name: 'Czynsz',
    amount: 1200,
    category: HomeBudgetCategory.FIXED_COSTS,
    spentOn: '2026-11-16',
    periodId: 1,
  };

  beforeEach(async () => {
    service = { editItem: vi.fn(() => of(item)) };
    await TestBed.configureTestingModule({
      imports: [HomeBudgetEditItemComponent],
      providers: [provideTaiga(), { provide: HomeBudgetService, useValue: service }],
    }).compileComponents();

    fixture = TestBed.createComponent(HomeBudgetEditItemComponent);
    fixture.componentRef.setInput('item', item);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('wypełnia formularz danymi wydatku', () => {
    expect(component.editForm.value).toEqual({ name: 'Czynsz', amount: 1200 });
  });

  it('zapisuje przyciętą nazwę z zachowaniem kategorii i emituje confirmed', () => {
    const confirmed = vi.fn();
    component.confirmed.subscribe(confirmed);
    component.editForm.setValue({ name: '  Czynsz za mieszkanie ', amount: 1300 });
    component.submit();
    expect(service.editItem).toHaveBeenCalledWith(7, {
      name: 'Czynsz za mieszkanie',
      amount: 1300,
      category: HomeBudgetCategory.FIXED_COSTS,
    });
    expect(confirmed).toHaveBeenCalled();
  });

  it('nie zapisuje niepoprawnych danych', () => {
    component.editForm.setValue({ name: '  ', amount: 10 });
    component.submit();
    component.editForm.setValue({ name: 'A', amount: 0 });
    component.submit();
    expect(service.editItem).not.toHaveBeenCalled();
  });

  it('odrzuca nazwę dłuższą niż 255 znaków i kwotę większą niż maksymalna', () => {
    component.editForm.setValue({ name: 'a'.repeat(255), amount: 9999999999.99 });
    expect(component.editForm.valid).toBe(true);
    component.editForm.setValue({ name: 'a'.repeat(256), amount: 10 });
    expect(component.editForm.controls.name.hasError('maxlength')).toBe(true);
    component.submit();
    component.editForm.setValue({ name: 'A', amount: 10000000000 });
    expect(component.editForm.controls.amount.hasError('max')).toBe(true);
    component.submit();
    expect(service.editItem).not.toHaveBeenCalled();
  });

  it('nie emituje confirmed po błędzie zapisu', async () => {
    const unhandled = vi.fn();
    const previous = config.onUnhandledError;
    config.onUnhandledError = unhandled;
    service.editItem.mockReturnValue(throwError(() => new Error('x')));
    const confirmed = vi.fn();
    component.confirmed.subscribe(confirmed);
    component.editForm.setValue({ name: 'Czynsz', amount: 1300 });
    component.submit();
    await new Promise((resolve) => setTimeout(resolve));
    config.onUnhandledError = previous;
    expect(unhandled).toHaveBeenCalled();
    expect(confirmed).not.toHaveBeenCalled();
    expect(component.editForm.value).toEqual({ name: 'Czynsz', amount: 1300 });
  });

  it('cancel emituje cancelled', () => {
    const cancelled = vi.fn();
    component.cancelled.subscribe(cancelled);
    component.cancel();
    expect(cancelled).toHaveBeenCalled();
  });
});
