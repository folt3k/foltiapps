import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideTaiga } from '@taiga-ui/core';
import { Subject } from 'rxjs';
import { NotesContainer } from './notes.container';
import { NotesService } from './notes.service';
import { NotesStore } from './notes.store';
import { NotesDialogService } from './notes-dialog.service';
import { UiNotes } from './notes-api.service';
import { UiNote } from './notes.models';
import { NotesGridComponent } from './notes-grid/notes-grid.component';

const note = (id: number, overrides: Partial<UiNote> = {}): UiNote => {
  return {
    id,
    title: `Note ${id}`,
    content: { type: 'doc' },
    pinned: false,
    position: null,
    createdAt: '2026-12-01T10:00:00Z',
    updatedAt: '2026-12-01T10:00:00Z',
    ...overrides,
  };
};

describe('NotesContainer', () => {
  let fixture: ComponentFixture<NotesContainer>;
  let el: HTMLElement;
  let store: NotesStore;
  let response: Subject<UiNotes>;
  let service: {
    loadNotes: ReturnType<typeof vi.fn>;
    moveNote: ReturnType<typeof vi.fn>;
    togglePinned: ReturnType<typeof vi.fn>;
    removeNote: ReturnType<typeof vi.fn>;
  };
  let dialog: { open: ReturnType<typeof vi.fn> };

  const button = (text: string): HTMLButtonElement | undefined =>
    Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.trim() === text);

  const headings = (): string[] =>
    Array.from(el.querySelectorAll('h2')).map((e) => e.textContent?.trim() ?? '');

  async function load(notes: UiNotes): Promise<void> {
    store.setNotes(notes);
    response.next(notes);
    await fixture.whenStable();
  }

  const grids = (): NotesGridComponent[] => {
    return fixture.debugElement
      .queryAll(By.directive(NotesGridComponent))
      .map((e) => e.componentInstance as NotesGridComponent);
  };

  beforeEach(async () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = vi.fn();
        disconnect = vi.fn();
      },
    );
    response = new Subject<UiNotes>();
    service = {
      loadNotes: vi.fn(() => response),
      moveNote: vi.fn(),
      togglePinned: vi.fn(),
      removeNote: vi.fn(),
    };
    dialog = { open: vi.fn() };
    await TestBed.configureTestingModule({
      imports: [NotesContainer],
      providers: [
        provideTaiga(),
        { provide: NotesService, useValue: service },
        { provide: NotesDialogService, useValue: dialog },
      ],
    }).compileComponents();

    store = TestBed.inject(NotesStore);
    store.setQuery('stale');
    fixture = TestBed.createComponent(NotesContainer);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('resets the query and shows the skeleton until notes are loaded', () => {
    expect(store.query()).toBe('');
    expect(service.loadNotes).toHaveBeenCalledTimes(1);
    expect(el.querySelector('fa-notes-skeleton')).not.toBeNull();
    expect(el.querySelector('fa-notes-toolbar')).toBeNull();
  });

  it('shows an error with retry when loading fails', async () => {
    response.error(new Error('x'));
    await fixture.whenStable();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Nie udało się wczytać notatek.');
    expect(el.querySelector('fa-notes-skeleton')).toBeNull();

    response = new Subject<UiNotes>();
    button('Spróbuj ponownie')!.click();
    await fixture.whenStable();
    expect(service.loadNotes).toHaveBeenCalledTimes(2);
    expect(el.querySelector('[role="alert"]')).toBeNull();
    expect(el.querySelector('fa-notes-skeleton')).not.toBeNull();
  });

  it('shows the empty state and opens a new note dialog', async () => {
    await load({ pinned: [], others: [] });
    expect(el.textContent).toContain('Nie masz jeszcze żadnych notatek.');
    const add = Array.from(el.querySelectorAll('.card button')).find((b) =>
      b.textContent?.includes('Dodaj notatkę'),
    ) as HTMLButtonElement;
    add.click();
    expect(dialog.open).toHaveBeenCalledWith(null);
  });

  it('shows both sections with headings', async () => {
    await load({ pinned: [note(1, { pinned: true, position: 0 })], others: [note(2)] });
    expect(headings()).toEqual(['Przypięte', 'Inne']);
    expect(el.querySelectorAll('fa-notes-grid').length).toBe(2);
    expect(el.querySelectorAll('fa-note-card').length).toBe(2);
  });

  it('hides the others heading without pinned notes', async () => {
    await load({ pinned: [], others: [note(2)] });
    expect(headings()).toEqual([]);
    expect(el.querySelectorAll('fa-notes-grid').length).toBe(1);
  });

  it('shows no results and clears the search', async () => {
    await load({ pinned: [], others: [note(2)] });
    store.setQuery('missing');
    await fixture.whenStable();
    expect(el.textContent).toContain('Brak wyników');
    expect(el.querySelector('fa-note-card')).toBeNull();

    button('Wyczyść wyszukiwanie')!.click();
    await fixture.whenStable();
    expect(store.query()).toBe('');
    expect(el.querySelectorAll('fa-note-card').length).toBe(1);
  });

  it('disables reordering of pinned notes while searching', async () => {
    await load({
      pinned: [note(1, { pinned: true, position: 0 }), note(2, { pinned: true, position: 1 })],
      others: [note(3)],
    });
    expect(grids().map((g) => g.sortable())).toEqual([true, false]);

    store.setQuery('note');
    await fixture.whenStable();
    expect(grids().map((g) => g.sortable())).toEqual([false, false]);
  });

  it('delegates moves to the service', async () => {
    await load({
      pinned: [note(1, { pinned: true, position: 0 }), note(2, { pinned: true, position: 1 })],
      others: [],
    });
    grids()[0].moved.emit({ id: 1, index: 1 });
    expect(service.moveNote).toHaveBeenCalledWith(1, 1);
  });

  it('opens a new note dialog from the floating button', async () => {
    await load({ pinned: [], others: [note(1)] });
    const fab = el.querySelector<HTMLButtonElement>('button.fixed\\!')!;
    fab.click();
    expect(dialog.open).toHaveBeenCalledWith(null);
  });
});
