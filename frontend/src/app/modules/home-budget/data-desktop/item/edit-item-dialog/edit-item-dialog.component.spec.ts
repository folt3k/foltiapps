import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTaiga } from '@taiga-ui/core';
import { POLYMORPHEUS_CONTEXT } from '@taiga-ui/polymorpheus';
import { of, Subject, throwError } from 'rxjs';
import { HomeBudgetCategory, HomeBudgetItem } from '@api';
import { HomeBudgetService } from '../../../home-budget.service';
import { UiHomeBudgetItem } from '../../../home-budget.store';
import { HomeBudgetEditItemDialogComponent } from './edit-item-dialog.component';

describe('HomeBudgetEditItemDialogComponent', () => {
  let fixture: ComponentFixture<HomeBudgetEditItemDialogComponent>;
  let component: HomeBudgetEditItemDialogComponent;
  let service: { editItem: ReturnType<typeof vi.fn>; removeItem: ReturnType<typeof vi.fn> };
  let context: {
    data: { item: UiHomeBudgetItem };
    completeWith: ReturnType<typeof vi.fn>;
    $implicit: { complete: ReturnType<typeof vi.fn> };
  };
  const item: UiHomeBudgetItem = {
    id: 7,
    name: 'Rent',
    amount: 1500,
    category: HomeBudgetCategory.FIXED_COSTS,
    spentOn: new Date('2026-11-16'),
    periodId: 1,
  };

  beforeEach(async () => {
    service = { editItem: vi.fn(() => of({})), removeItem: vi.fn() };
    context = { data: { item }, completeWith: vi.fn(), $implicit: { complete: vi.fn() } };
    await TestBed.configureTestingModule({
      imports: [HomeBudgetEditItemDialogComponent],
      providers: [
        provideTaiga(),
        { provide: HomeBudgetService, useValue: service },
        { provide: POLYMORPHEUS_CONTEXT, useValue: context },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(HomeBudgetEditItemDialogComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('prefills the form with the item data', () => {
    expect(component.form.value).toEqual({ name: 'Rent', amount: 1500 });
  });

  it('capitalizes the first letter of the typed name', async () => {
    const input: HTMLInputElement = fixture.nativeElement.querySelector('#home-budget-edit-item-name');
    input.value = 'electricity';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(component.form.controls.name.value).toBe('Electricity');
  });

  it('saves trimmed changes and closes with saved result', () => {
    component.form.setValue({ name: '  Electricity  ', amount: 200 });
    component.submit();
    expect(service.editItem).toHaveBeenCalledWith(7, {
      name: 'Electricity',
      amount: 200,
      category: HomeBudgetCategory.FIXED_COSTS,
    });
    expect(context.completeWith).toHaveBeenCalledWith('saved');
  });

  it('does not save invalid data', () => {
    component.form.setValue({ name: '   ', amount: 10 });
    component.submit();
    component.form.setValue({ name: 'Electricity', amount: 0 });
    component.submit();
    component.form.setValue({ name: 'a'.repeat(256), amount: 10 });
    component.submit();
    expect(service.editItem).not.toHaveBeenCalled();
    expect(component.form.touched).toBe(true);
  });

  it('shows an error and stays open when saving fails', async () => {
    service.editItem.mockReturnValue(throwError(() => new Error('x')));
    component.submit();
    await fixture.whenStable();
    expect(component.saving()).toBe(false);
    expect(context.completeWith).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'Nie udało się zapisać zmian.',
    );
  });

  it('removes the item and closes with removed result', () => {
    component.remove();
    expect(service.removeItem).toHaveBeenCalledWith(item);
    expect(context.completeWith).toHaveBeenCalledWith('removed');
  });

  it('does not remove the item while saving', () => {
    service.editItem.mockReturnValue(new Subject<HomeBudgetItem>());
    component.submit();
    component.remove();
    expect(service.removeItem).not.toHaveBeenCalled();
  });

  it('cancel closes the dialog without result', () => {
    const cancel: HTMLButtonElement = Array.from<HTMLButtonElement>(
      fixture.nativeElement.querySelectorAll('button'),
    ).find((e) => e.textContent?.includes('Anuluj'))!;
    cancel.click();
    expect(context.$implicit.complete).toHaveBeenCalled();
    expect(context.completeWith).not.toHaveBeenCalled();
  });
});
