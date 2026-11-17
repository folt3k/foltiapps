import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideTaiga } from '@taiga-ui/core';
import { TuiDay, TuiDayRange } from '@taiga-ui/cdk';
import { POLYMORPHEUS_CONTEXT } from '@taiga-ui/polymorpheus';
import { of, Subject, throwError } from 'rxjs';
import { HomeBudgetPeriod } from '@api';
import { HomeBudgetService } from '../home-budget.service';
import { HomeBudgetStore } from '../home-budget.store';
import { HomeBudgetAddPeriodDialogComponent } from './add-period-dialog.component';

describe('HomeBudgetAddPeriodDialogComponent', () => {
  let fixture: ComponentFixture<HomeBudgetAddPeriodDialogComponent>;
  let component: HomeBudgetAddPeriodDialogComponent;
  let el: HTMLElement;
  let store: HomeBudgetStore;
  let service: { addPeriod: ReturnType<typeof vi.fn> };
  let context: {
    data: { initialRange: TuiDayRange | null };
    completeWith: ReturnType<typeof vi.fn>;
    $implicit: { complete: ReturnType<typeof vi.fn> };
  };
  const created: HomeBudgetPeriod = { id: 3, startDate: '2026-12-15', endDate: '2027-01-14' };
  const initialRange = new TuiDayRange(new TuiDay(2026, 11, 15), new TuiDay(2027, 0, 14));

  function alert(): HTMLElement | null {
    return el.querySelector('[role="alert"]');
  }

  function submitButton(): HTMLButtonElement {
    return el.querySelector('button[type="submit"]')!;
  }

  async function create(range: TuiDayRange | null = initialRange): Promise<void> {
    context = { data: { initialRange: range }, completeWith: vi.fn(), $implicit: { complete: vi.fn() } };
    await TestBed.configureTestingModule({
      imports: [HomeBudgetAddPeriodDialogComponent],
      providers: [
        provideTaiga(),
        { provide: HomeBudgetService, useValue: service },
        { provide: POLYMORPHEUS_CONTEXT, useValue: context },
      ],
    }).compileComponents();
    store = TestBed.inject(HomeBudgetStore);
    store.setPeriods([
      { id: 1, startDate: '2026-10-13', endDate: '2026-11-14' },
      { id: 2, startDate: '2026-11-15', endDate: '2026-12-14' },
    ]);
    fixture = TestBed.createComponent(HomeBudgetAddPeriodDialogComponent);
    component = fixture.componentInstance;
    el = fixture.nativeElement;
    await fixture.whenStable();
  }

  beforeEach(() => {
    service = { addPeriod: vi.fn(() => of(created)) };
  });

  it('ustawia początkowy zakres z danych dialogu', async () => {
    await create();
    expect(component.form.controls.range.value).toBe(initialRange);
    expect(submitButton().disabled).toBe(false);
    expect(el.querySelector('label')?.textContent).toContain('Zakres dat okresu');
  });

  it('wymaga zakresu dat', async () => {
    await create(null);
    expect(component.form.controls.range.invalid).toBe(true);
    expect(submitButton().disabled).toBe(true);
    component.submit();
    expect(service.addPeriod).not.toHaveBeenCalled();
    expect(component.form.controls.range.touched).toBe(true);
  });

  it('blokuje dni należące do istniejących okresów, z granicami włącznie', async () => {
    await create();
    const disabled = component.disabledItemHandler();
    expect(disabled(new TuiDay(2026, 9, 12))).toBe(false);
    expect(disabled(new TuiDay(2026, 9, 13))).toBe(true);
    expect(disabled(new TuiDay(2026, 10, 1))).toBe(true);
    expect(disabled(new TuiDay(2026, 11, 14))).toBe(true);
    expect(disabled(new TuiDay(2026, 11, 15))).toBe(false);
  });

  it('tworzy okres i zamyka dialog po sukcesie', async () => {
    await create();
    const response = new Subject<HomeBudgetPeriod>();
    service.addPeriod.mockReturnValue(response);
    component.submit();
    await fixture.whenStable();

    expect(service.addPeriod).toHaveBeenCalledWith(initialRange);
    expect(component.saving()).toBe(true);
    expect(submitButton().disabled).toBe(true);

    component.submit();
    expect(service.addPeriod).toHaveBeenCalledTimes(1);

    response.next(created);
    response.complete();
    expect(component.saving()).toBe(false);
    expect(context.completeWith).toHaveBeenCalledTimes(1);
  });

  it('kliknięcie przycisku Utwórz wysyła formularz', async () => {
    await create();
    submitButton().click();
    await fixture.whenStable();
    expect(service.addPeriod).toHaveBeenCalledWith(initialRange);
    expect(context.completeWith).toHaveBeenCalledTimes(1);
  });

  it('pole zakresu jest powiązane z kontrolką formularza', async () => {
    await create();
    expect(el.querySelector('form')).not.toBeNull();
    expect(el.querySelector('input[formcontrolname="range"]')).not.toBeNull();
    component.form.controls.range.setValue(null);
    await fixture.whenStable();
    expect(component.form.invalid).toBe(true);
    expect(submitButton().disabled).toBe(true);
  });

  it('wysyła zakres zmieniony przez użytkownika', async () => {
    await create();
    const changed = new TuiDayRange(new TuiDay(2027, 0, 15), new TuiDay(2027, 1, 14));
    component.form.controls.range.setValue(changed);
    await fixture.whenStable();
    submitButton().click();
    await fixture.whenStable();
    expect(service.addPeriod).toHaveBeenCalledWith(changed);
  });

  it('zdarzenie submit formularza tworzy okres', async () => {
    await create();
    el.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
    expect(service.addPeriod).toHaveBeenCalledWith(initialRange);
  });

  it('pokazuje komunikat o nakładaniu się okresów po błędzie 409', async () => {
    await create();
    service.addPeriod.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 409 })));
    component.submit();
    await fixture.whenStable();

    expect(alert()?.textContent).toContain('Wybrany zakres nakłada się na istniejący okres.');
    expect(component.saving()).toBe(false);
    expect(context.completeWith).not.toHaveBeenCalled();
  });

  it('pokazuje ogólny komunikat po innym błędzie i czyści go przy kolejnej próbie', async () => {
    await create();
    service.addPeriod.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 500 })));
    component.submit();
    await fixture.whenStable();
    expect(alert()?.textContent).toContain('Nie udało się utworzyć okresu.');

    const response = new Subject<HomeBudgetPeriod>();
    service.addPeriod.mockReturnValueOnce(response);
    component.submit();
    await fixture.whenStable();
    expect(alert()).toBeNull();
  });

  it('anuluj zamyka dialog bez tworzenia okresu', async () => {
    await create();
    const cancel = Array.from(el.querySelectorAll('button')).find((e) => e.textContent?.includes('Anuluj'))!;
    cancel.click();
    expect(context.$implicit.complete).toHaveBeenCalledTimes(1);
    expect(service.addPeriod).not.toHaveBeenCalled();
  });
});
