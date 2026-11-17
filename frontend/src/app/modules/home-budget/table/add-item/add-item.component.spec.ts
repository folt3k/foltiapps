import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTaiga } from '@taiga-ui/core';
import { of, throwError } from 'rxjs';
import { HomeBudgetCategory } from '@api';
import { HomeBudgetService } from '../../home-budget.service';
import { HomeBudgetAddItemComponent } from './add-item.component';

describe('HomeBudgetAddItemComponent', () => {
  let component: HomeBudgetAddItemComponent;
  let fixture: ComponentFixture<HomeBudgetAddItemComponent>;
  let service: { addItem: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    service = { addItem: vi.fn(() => of({})) };
    await TestBed.configureTestingModule({
      imports: [HomeBudgetAddItemComponent],
      providers: [provideTaiga(), { provide: HomeBudgetService, useValue: service }],
    }).compileComponents();

    fixture = TestBed.createComponent(HomeBudgetAddItemComponent);
    fixture.componentRef.setInput('category', HomeBudgetCategory.ENTERTAINMENT);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('domyślnie pokazuje przycisk dodawania, a po kliknięciu formularz', async () => {
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
    fixture.nativeElement.querySelector('button').click();
    await fixture.whenStable();
    expect(component.open()).toBe(true);
    expect(fixture.nativeElement.querySelector('form')).not.toBeNull();
  });

  it('wysyła przyciętą nazwę, kwotę i kategorię kolumny, a potem czyści formularz', () => {
    component.addForm.setValue({ name: '  Kawa  ', amount: 12.5 });
    component.submit();
    expect(service.addItem).toHaveBeenCalledWith({
      name: 'Kawa',
      amount: 12.5,
      category: HomeBudgetCategory.ENTERTAINMENT,
    });
    expect(component.saving()).toBe(false);
    expect(component.addForm.value).toEqual({ name: '', amount: null });
  });

  it('nie wysyła formularza z pustą nazwą, nazwą z samych spacji lub kwotą <= 0', () => {
    component.addForm.setValue({ name: '', amount: 10 });
    component.submit();
    component.addForm.setValue({ name: '   ', amount: 10 });
    component.submit();
    component.addForm.setValue({ name: 'Kawa', amount: 0 });
    component.submit();
    component.addForm.setValue({ name: 'Kawa', amount: null });
    component.submit();
    expect(service.addItem).not.toHaveBeenCalled();
    expect(component.addForm.touched).toBe(true);
  });

  it('po błędzie zachowuje dane formularza i zdejmuje saving', () => {
    service.addItem.mockReturnValue(throwError(() => new Error('x')));
    component.addForm.setValue({ name: 'Kawa', amount: 5 });
    component.submit();
    expect(component.saving()).toBe(false);
    expect(component.addForm.value).toEqual({ name: 'Kawa', amount: 5 });
  });

  it('odrzuca nazwę dłuższą niż 255 znaków i kwotę większą niż maksymalna', () => {
    component.addForm.setValue({ name: 'a'.repeat(255), amount: 9999999999.99 });
    expect(component.addForm.valid).toBe(true);
    component.addForm.setValue({ name: 'a'.repeat(256), amount: 10 });
    expect(component.addForm.controls.name.hasError('maxlength')).toBe(true);
    component.submit();
    component.addForm.setValue({ name: 'Kawa', amount: 10000000000 });
    expect(component.addForm.controls.amount.hasError('max')).toBe(true);
    component.submit();
    expect(service.addItem).not.toHaveBeenCalled();
  });

  it('akceptuje minimalną kwotę 0.01 i odrzuca mniejszą', () => {
    component.addForm.setValue({ name: 'Kawa', amount: 0.001 });
    expect(component.addForm.controls.amount.hasError('min')).toBe(true);
    component.addForm.setValue({ name: 'Kawa', amount: 0.01 });
    component.submit();
    expect(service.addItem).toHaveBeenCalledWith({
      name: 'Kawa',
      amount: 0.01,
      category: HomeBudgetCategory.ENTERTAINMENT,
    });
  });

  it('po zamknięciu formularza przenosi fokus na przycisk „Dodaj wydatek”', async () => {
    fixture.nativeElement.querySelector('button').click();
    await fixture.whenStable();
    component.close();
    await fixture.whenStable();
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    expect(button.textContent).toContain('Dodaj wydatek');
    expect(document.activeElement).toBe(button);
  });

  it('Escape w polu nazwy zamyka formularz', async () => {
    component.start();
    await fixture.whenStable();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await fixture.whenStable();
    expect(component.open()).toBe(false);
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
  });

  it('close zamyka i czyści formularz', () => {
    component.start();
    component.addForm.setValue({ name: 'Kawa', amount: 5 });
    component.close();
    expect(component.open()).toBe(false);
    expect(component.addForm.value).toEqual({ name: '', amount: null });
  });
});
