import { signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { TUI_BREAKPOINT, TuiDialogService } from '@taiga-ui/core';
import { NotesDialogService } from './notes-dialog.service';
import { UiNote } from './notes.models';

const NOTE: UiNote = {
  id: 1,
  title: 'Title',
  content: { type: 'doc' },
  pinned: false,
  position: null,
  createdAt: '2026-12-01T10:00:00Z',
  updatedAt: '2026-12-01T10:00:00Z',
};

describe('NotesDialogService', () => {
  let service: NotesDialogService;
  let dialogs: { open: ReturnType<typeof vi.fn> };
  let breakpoint: WritableSignal<'desktopLarge' | 'desktopSmall' | 'mobile'>;

  const options = (): Record<string, unknown> => dialogs.open.mock.calls[0][1];

  beforeEach(() => {
    dialogs = { open: vi.fn(() => of(undefined)) };
    breakpoint = signal('desktopLarge');
    TestBed.configureTestingModule({
      providers: [
        { provide: TuiDialogService, useValue: dialogs },
        { provide: TUI_BREAKPOINT, useValue: breakpoint },
      ],
    });
    service = TestBed.inject(NotesDialogService);
  });

  it('opens a dismissible new note dialog on desktop', () => {
    service.open(null);
    expect(dialogs.open).toHaveBeenCalledTimes(1);
    expect(options()).toMatchObject({
      size: 'm',
      appearance: 'taiga notes',
      dismissible: true,
      closable: true,
      data: { note: null },
    });
  });

  it('opens an edit dialog for an existing note', () => {
    service.open(NOTE);
    expect(options()).toMatchObject({ data: { note: NOTE } });
    expect(options()).not.toHaveProperty('label');
  });

  it('uses the fullscreen appearance without the close button on mobile', () => {
    breakpoint.set('mobile');
    service.open(null);
    expect(options()).toMatchObject({ appearance: 'fullscreen notes', closable: false, dismissible: true });
  });

  it('keeps the taiga appearance on small desktops', () => {
    breakpoint.set('desktopSmall');
    service.open(NOTE);
    expect(options()).toMatchObject({ appearance: 'taiga notes', closable: true });
  });
});
