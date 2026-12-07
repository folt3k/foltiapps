import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTaiga, TuiDialogService } from '@taiga-ui/core';
import { TuiDay } from '@taiga-ui/cdk';
import { PolymorpheusComponent } from '@taiga-ui/polymorpheus';
import { EMPTY, of, Subject } from 'rxjs';
import { HomeBudgetService } from '../home-budget.service';
import { HomeBudgetStore } from '../home-budget.store';
import { HomeBudgetAddPeriodDialogComponent } from '../add-period-dialog/add-period-dialog.component';
import { HOME_BUDGET_PERIOD_HEADING_ID } from '../home-budget.models';
import { HomeBudgetAddPeriodComponent } from './add-period.component';

describe('HomeBudgetAddPeriodComponent', () => {
  let fixture: ComponentFixture<HomeBudgetAddPeriodComponent>;
  let store: HomeBudgetStore;
  let dialogs: { open: ReturnType<typeof vi.fn> };

  function button(): HTMLButtonElement {
    return fixture.nativeElement.querySelector('button');
  }

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 10, 16, 12));
    dialogs = { open: vi.fn(() => EMPTY) };
    await TestBed.configureTestingModule({
      imports: [HomeBudgetAddPeriodComponent],
      providers: [
        provideTaiga(),
        { provide: HomeBudgetService, useValue: {} },
        { provide: TuiDialogService, useValue: dialogs },
      ],
    }).compileComponents();

    store = TestBed.inject(HomeBudgetStore);
    fixture = TestBed.createComponent(HomeBudgetAddPeriodComponent);
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.getElementById(HOME_BUDGET_PERIOD_HEADING_ID)?.remove();
    document.getElementById('other-focus')?.remove();
  });

  function appendHeading(): HTMLElement {
    const heading = document.createElement('h2');
    heading.id = HOME_BUDGET_PERIOD_HEADING_ID;
    heading.tabIndex = -1;
    document.body.appendChild(heading);
    return heading;
  }

  it('renders the button with the default outline-grayscale appearance', () => {
    expect(button().textContent).toContain('Dodaj nowy okres wydatkowy');
    expect(button().getAttribute('data-appearance')).toBe('outline-grayscale');
  });

  it('accepts the appearance from the input', async () => {
    fixture.componentRef.setInput('appearance', 'primary');
    await fixture.whenStable();
    expect(button().getAttribute('data-appearance')).toBe('primary');
  });

  it('opens the dialog with a range suggested from existing periods', () => {
    store.setPeriods([{ id: 1, startDate: '2026-11-01', endDate: '2026-11-30' }]);
    button().click();

    expect(dialogs.open).toHaveBeenCalledTimes(1);
    const [content, options] = dialogs.open.mock.calls[0];
    expect(content).toBeInstanceOf(PolymorpheusComponent);
    expect((content as PolymorpheusComponent<unknown>).component).toBe(HomeBudgetAddPeriodDialogComponent);
    expect(options.label).toBe('Nowy okres wydatkowy');
    expect(options.data.initialRange.from.daySame(new TuiDay(2026, 11, 1))).toBe(true);
    expect(options.data.initialRange.to.daySame(new TuiDay(2026, 11, 31))).toBe(true);
  });

  it('without periods suggests a range starting today', () => {
    button().click();
    const [, options] = dialogs.open.mock.calls[0];
    expect(options.data.initialRange.from.daySame(new TuiDay(2026, 10, 16))).toBe(true);
  });

  it('moves focus to the period heading after creating a period when focus was lost', async () => {
    const heading = appendHeading();
    const closed = new Subject<void>();
    dialogs.open.mockReturnValue(closed);
    button().click();
    (document.activeElement as HTMLElement | null)?.blur();
    expect(document.activeElement).toBe(document.body);

    closed.next();
    closed.complete();
    TestBed.tick();
    await fixture.whenStable();

    expect(document.activeElement).toBe(heading);
  });

  it('does not move focus when another element has focus', async () => {
    const heading = appendHeading();
    const other = document.createElement('button');
    other.id = 'other-focus';
    document.body.appendChild(other);
    dialogs.open.mockReturnValue(of(undefined));
    other.focus();
    button().click();
    other.focus();

    TestBed.tick();
    await fixture.whenStable();

    expect(document.activeElement).toBe(other);
    expect(document.activeElement).not.toBe(heading);
  });

  it('does not move focus after the dialog is cancelled', async () => {
    const heading = appendHeading();
    button().click();
    (document.activeElement as HTMLElement | null)?.blur();

    TestBed.tick();
    await fixture.whenStable();

    expect(document.activeElement).not.toBe(heading);
  });
});
