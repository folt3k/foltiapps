import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTaiga, TuiDialogService } from '@taiga-ui/core';
import { EMPTY } from 'rxjs';
import { HomeBudgetCategory } from '@api';
import { HomeBudgetAddItemComponent } from './add-item.component';

describe('HomeBudgetAddItemComponent', () => {
  let fixture: ComponentFixture<HomeBudgetAddItemComponent>;
  let dialogs: { open: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    dialogs = { open: vi.fn(() => EMPTY) };
    await TestBed.configureTestingModule({
      imports: [HomeBudgetAddItemComponent],
      providers: [provideTaiga(), { provide: TuiDialogService, useValue: dialogs }],
    }).compileComponents();

    fixture = TestBed.createComponent(HomeBudgetAddItemComponent);
    fixture.componentRef.setInput('category', HomeBudgetCategory.ENTERTAINMENT);
    await fixture.whenStable();
  });

  it('renders the add expense button', () => {
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    expect(button.textContent).toContain('Dodaj wydatek');
  });

  it('opens the add item dialog for the column category', () => {
    fixture.nativeElement.querySelector('button').click();
    expect(dialogs.open).toHaveBeenCalledTimes(1);
    const [, options] = dialogs.open.mock.calls[0];
    expect(options).toEqual({
      label: 'Nowy wydatek – Zachcianki',
      size: 's',
      data: { category: HomeBudgetCategory.ENTERTAINMENT },
    });
  });

  it('hides the button until hover by default', () => {
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    expect(fixture.componentInstance.revealOnHover()).toBe(true);
    expect(button.classList).toContain('opacity-0');
  });

  it('keeps the button visible when hover reveal is disabled', async () => {
    fixture.componentRef.setInput('revealOnHover', false);
    await fixture.whenStable();
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    expect(button.classList).not.toContain('opacity-0');
  });
});
