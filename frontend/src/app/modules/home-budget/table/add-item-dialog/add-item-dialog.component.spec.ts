import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTaiga } from '@taiga-ui/core';
import { POLYMORPHEUS_CONTEXT } from '@taiga-ui/polymorpheus';
import { of, throwError } from 'rxjs';
import { HomeBudgetCategory } from '@api';
import { HomeBudgetService } from '../../home-budget.service';
import { HomeBudgetAddItemDialogComponent } from './add-item-dialog.component';

describe('HomeBudgetAddItemDialogComponent', () => {
  let fixture: ComponentFixture<HomeBudgetAddItemDialogComponent>;
  let component: HomeBudgetAddItemDialogComponent;
  let service: { addItem: ReturnType<typeof vi.fn> };
  let context: {
    data: { category: HomeBudgetCategory };
    completeWith: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    service = { addItem: vi.fn(() => of({})) };
    context = { data: { category: HomeBudgetCategory.ENTERTAINMENT }, completeWith: vi.fn() };
    await TestBed.configureTestingModule({
      imports: [HomeBudgetAddItemDialogComponent],
      providers: [
        provideTaiga(),
        { provide: HomeBudgetService, useValue: service },
        { provide: POLYMORPHEUS_CONTEXT, useValue: context },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(HomeBudgetAddItemDialogComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('sends trimmed name, amount and category, then resets the form', () => {
    component.form.setValue({ name: '  Coffee  ', amount: 12.5 });
    component.submit();
    expect(service.addItem).toHaveBeenCalledWith({
      name: 'Coffee',
      amount: 12.5,
      category: HomeBudgetCategory.ENTERTAINMENT,
    });
    expect(component.saving()).toBe(false);
    expect(component.lastAdded()).toBe('Coffee');
    expect(component.form.value).toEqual({ name: '', amount: null });
    expect(context.completeWith).not.toHaveBeenCalled();
  });

  it('does not submit empty or blank name or non-positive amount', () => {
    component.form.setValue({ name: '', amount: 10 });
    component.submit();
    component.form.setValue({ name: '   ', amount: 10 });
    component.submit();
    component.form.setValue({ name: 'Coffee', amount: 0 });
    component.submit();
    component.form.setValue({ name: 'Coffee', amount: null });
    component.submit();
    expect(service.addItem).not.toHaveBeenCalled();
    expect(component.form.touched).toBe(true);
  });

  it('keeps form data and shows an error when saving fails', async () => {
    service.addItem.mockReturnValue(throwError(() => new Error('x')));
    component.form.setValue({ name: 'Coffee', amount: 5 });
    component.submit();
    await fixture.whenStable();
    expect(component.saving()).toBe(false);
    expect(component.form.value).toEqual({ name: 'Coffee', amount: 5 });
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'Nie udało się dodać wydatku.',
    );
  });

  it('rejects too long name and too large amount', () => {
    component.form.setValue({ name: 'a'.repeat(255), amount: 9999999999.99 });
    expect(component.form.valid).toBe(true);
    component.form.setValue({ name: 'a'.repeat(256), amount: 10 });
    expect(component.form.controls.name.hasError('maxlength')).toBe(true);
    component.submit();
    component.form.setValue({ name: 'Coffee', amount: 10000000000 });
    expect(component.form.controls.amount.hasError('max')).toBe(true);
    component.submit();
    expect(service.addItem).not.toHaveBeenCalled();
  });

  it('accepts the minimal amount of 0.01 and rejects lower', () => {
    component.form.setValue({ name: 'Coffee', amount: 0.001 });
    expect(component.form.controls.amount.hasError('min')).toBe(true);
    component.form.setValue({ name: 'Coffee', amount: 0.01 });
    component.submit();
    expect(service.addItem).toHaveBeenCalledWith({
      name: 'Coffee',
      amount: 0.01,
      category: HomeBudgetCategory.ENTERTAINMENT,
    });
  });

  it('closes the dialog', () => {
    component.close();
    expect(context.completeWith).toHaveBeenCalled();
  });
});
