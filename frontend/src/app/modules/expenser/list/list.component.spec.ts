import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideTaiga, TuiDialogService } from '@taiga-ui/core';
import { TUI_CONFIRM } from '@taiga-ui/kit';
import { EMPTY, of } from 'rxjs';
import { ExpenserListComponent } from './list.component';
import { ExpenserService } from '../expenser.service';
import { ExpenserStore } from '../expenser.store';

describe('ExpenserListComponent', () => {
  let component: ExpenserListComponent;
  let fixture: ComponentFixture<ExpenserListComponent>;
  let store: ExpenserStore;
  let dialogs: { open: ReturnType<typeof vi.fn> };
  let service: { removeAllItems: ReturnType<typeof vi.fn> };

  const clearButton = (): HTMLButtonElement =>
    fixture.nativeElement.querySelector('button[title="Wyczyść listę"]');

  beforeEach(async () => {
    dialogs = { open: vi.fn(() => EMPTY) };
    service = { removeAllItems: vi.fn(() => of(undefined)) };
    await TestBed.configureTestingModule({
      imports: [ExpenserListComponent],
      providers: [
        provideTaiga(),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: TuiDialogService, useValue: dialogs },
        { provide: ExpenserService, useValue: service },
      ],
    }).compileComponents();

    store = TestBed.inject(ExpenserStore);
    fixture = TestBed.createComponent(ExpenserListComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  const setItems = async (count: number) => {
    store.setItems(
      Array.from({ length: count }, (_, i) => ({
        id: i + 1,
        name: `Expense ${i + 1}`,
        value: 10,
        done: false,
      })),
    );
    await fixture.whenStable();
  };

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders the clear button next to the header aligned to the right', () => {
    const button = clearButton();
    expect(button).toBeTruthy();
    expect(button.classList).toContain('ml-auto');
    expect(button.parentElement?.querySelector('h2')?.textContent).toContain('Wydatki');
  });

  it('provides an accessible label for the clear button', () => {
    expect(clearButton().getAttribute('aria-label')).toBe('Wyczyść listę wydatków');
  });

  it('disables the clear button when the list is empty', () => {
    expect(clearButton().disabled).toBe(true);
  });

  it('enables the clear button when the list has items', async () => {
    await setItems(2);
    expect(clearButton().disabled).toBe(false);
  });

  it('opens the confirm dialog with the number of items when clicked', async () => {
    await setItems(3);
    clearButton().click();

    expect(dialogs.open).toHaveBeenCalledTimes(1);
    const [content, options] = dialogs.open.mock.calls[0];
    expect(content).toBe(TUI_CONFIRM);
    expect(options.label).toBe('Usunąć wszystkie wydatki?');
    expect(options.size).toBe('s');
    expect(options.data.yes).toBe('Usuń');
    expect(options.data.no).toBe('Anuluj');
    expect(options.data.content).toContain('(3)');
  });

  it('removes all items after confirmation', async () => {
    await setItems(2);
    dialogs.open.mockReturnValue(of(true));

    component.clearAll();

    expect(service.removeAllItems).toHaveBeenCalledTimes(1);
  });

  it('does not remove items when the dialog is declined', async () => {
    await setItems(2);
    dialogs.open.mockReturnValue(of(false));

    component.clearAll();

    expect(service.removeAllItems).not.toHaveBeenCalled();
  });

  it('does not remove items when the dialog is dismissed', async () => {
    await setItems(2);

    component.clearAll();

    expect(service.removeAllItems).not.toHaveBeenCalled();
  });
});
