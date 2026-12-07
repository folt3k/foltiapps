import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTaiga, TuiDialogService } from '@taiga-ui/core';
import { EMPTY, of } from 'rxjs';
import { HomeBudgetCategory } from '@api';
import { UiHomeBudgetItem } from '../../home-budget.store';
import { HomeBudgetItemComponent } from './item.component';

describe('HomeBudgetItemComponent', () => {
  let component: HomeBudgetItemComponent;
  let fixture: ComponentFixture<HomeBudgetItemComponent>;
  let dialogs: { open: ReturnType<typeof vi.fn> };
  const item: UiHomeBudgetItem = {
    id: 4,
    name: 'Cinema',
    amount: 32.5,
    category: HomeBudgetCategory.CULTURE_DEVELOPMENT,
    spentOn: new Date('2026-11-16'),
    periodId: 1,
  };

  function button(): HTMLButtonElement {
    return fixture.nativeElement.querySelector('button');
  }

  beforeEach(async () => {
    dialogs = { open: vi.fn(() => EMPTY) };
    await TestBed.configureTestingModule({
      imports: [HomeBudgetItemComponent],
      providers: [provideTaiga(), { provide: TuiDialogService, useValue: dialogs }],
    }).compileComponents();

    fixture = TestBed.createComponent(HomeBudgetItemComponent);
    fixture.componentRef.setInput('item', item);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('displays name and amount', () => {
    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Cinema');
    expect(text).toContain('32.5 zł');
    expect(button().getAttribute('aria-label')).toBe('Edytuj wydatek Cinema, 32.5 zł');
  });

  it('opens the edit dialog with the item', () => {
    button().click();
    expect(dialogs.open).toHaveBeenCalledTimes(1);
    const [, options] = dialogs.open.mock.calls[0];
    expect(options).toEqual({ label: 'Edycja wydatku', size: 's', data: { item } });
  });

  it('emits detached when the item was removed in the dialog', () => {
    const detached = vi.fn();
    component.detached.subscribe(detached);
    dialogs.open.mockReturnValue(of('removed'));
    component.open();
    expect(detached).toHaveBeenCalled();
  });

  it('does not emit detached when the item was saved', () => {
    const detached = vi.fn();
    component.detached.subscribe(detached);
    dialogs.open.mockReturnValue(of('saved'));
    component.open();
    expect(detached).not.toHaveBeenCalled();
  });

  it('disables the button while loading', async () => {
    fixture.componentRef.setInput('item', { ...item, loading: true });
    await fixture.whenStable();
    expect(button().disabled).toBe(true);
  });
});
