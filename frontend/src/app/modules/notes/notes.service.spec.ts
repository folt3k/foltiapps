import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { TuiNotificationService } from '@taiga-ui/core';
import { NotesApiService, UiNotes } from './notes-api.service';
import { NotesService } from './notes.service';
import { NotesStore } from './notes.store';
import { EMPTY_NOTE_CONTENT, NoteContent, UiNote } from './notes.models';
import { UndoableRemoval, UndoRemoveService } from '../../shared/services/undo-remove.service';

const doc = (text: string): NoteContent => ({
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
});

const note = (id: number, overrides: Partial<UiNote> = {}): UiNote => {
  return {
    id,
    title: `Note ${id}`,
    content: doc(`Text ${id}`),
    pinned: false,
    position: null,
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    ...overrides,
  };
};

describe('NotesService', () => {
  let service: NotesService;
  let store: NotesStore;
  let api: {
    getNotes: ReturnType<typeof vi.fn>;
    addNote: ReturnType<typeof vi.fn>;
    editNote: ReturnType<typeof vi.fn>;
    removeNote: ReturnType<typeof vi.fn>;
    updatePinned: ReturnType<typeof vi.fn>;
    moveNote: ReturnType<typeof vi.fn>;
  };
  let undoRemove: { schedule: ReturnType<typeof vi.fn>; flush: ReturnType<typeof vi.fn> };
  let notifications: { open: ReturnType<typeof vi.fn> };

  const scheduled = (): UndoableRemoval => undoRemove.schedule.mock.calls[0][0];

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-11T12:00:00.000Z'));
    api = {
      getNotes: vi.fn(() => of({ pinned: [], others: [] })),
      addNote: vi.fn(),
      editNote: vi.fn(),
      removeNote: vi.fn(() => of(undefined)),
      updatePinned: vi.fn(() => of(undefined)),
      moveNote: vi.fn(() => of(undefined)),
    };
    undoRemove = { schedule: vi.fn(), flush: vi.fn() };
    notifications = { open: vi.fn(() => of(undefined)) };
    TestBed.configureTestingModule({
      providers: [
        { provide: NotesApiService, useValue: api },
        { provide: UndoRemoveService, useValue: undoRemove },
        { provide: TuiNotificationService, useValue: notifications },
      ],
    });
    service = TestBed.inject(NotesService);
    store = TestBed.inject(NotesStore);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('loadNotes stores the loaded notes', () => {
    const notes: UiNotes = { pinned: [note(1, { pinned: true, position: 0 })], others: [note(2)] };
    api.getNotes.mockReturnValue(of(notes));
    let result: UiNotes | undefined;
    service.loadNotes().subscribe((e) => (result = e));
    expect(result).toBe(notes);
    expect(store.notes().map((e) => e.id)).toEqual([1, 2]);
  });

  it('loadNotes propagates errors', () => {
    api.getNotes.mockReturnValue(throwError(() => new Error('x')));
    let failed = false;
    service.loadNotes().subscribe({ error: () => (failed = true) });
    expect(failed).toBe(true);
  });

  describe('createNote', () => {
    it('adds a loading temporary note and replaces it with the saved one', () => {
      const response = new Subject<UiNote>();
      api.addNote.mockReturnValue(response);
      const content = doc('Milk');
      service.createNote('', content, false);

      expect(api.addNote).toHaveBeenCalledWith({ title: '', content, pinned: false });
      const temp = store.notes()[0];
      expect(temp.id).toBeLessThan(0);
      expect(temp).toMatchObject({
        title: null,
        content,
        pinned: false,
        position: null,
        loading: true,
        createdAt: '2026-12-11T12:00:00.000Z',
      });

      response.next(note(10, { content }));
      expect(store.notes().map((e) => e.id)).toEqual([10]);
      expect(store.findNote(10)?.loading).toBeUndefined();
    });

    it('puts a pinned note first', () => {
      store.setNotes({ pinned: [note(1, { pinned: true, position: 0 })], others: [] });
      api.addNote.mockReturnValue(new Subject());
      service.createNote('Title', doc('Milk'), true);
      expect(store.pinned().map((e) => e.title)).toEqual(['Title', 'Note 1']);
      expect(store.pinned().map((e) => e.position)).toEqual([0, 1]);
    });

    it('removes the temporary note and shows an error on failure', () => {
      store.setNotes({ pinned: [], others: [note(1)] });
      api.addNote.mockReturnValue(throwError(() => new Error('x')));
      service.createNote('Title', doc('Milk'), false);
      expect(store.notes().map((e) => e.id)).toEqual([1]);
      expect(notifications.open).toHaveBeenCalledWith(
        'Nie udało się zapisać notatki.',
        expect.objectContaining({ appearance: 'negative' }),
      );
    });
  });

  describe('updateNote', () => {
    it('updates optimistically and stores the saved note', () => {
      const existing = note(1, { pinned: true, position: 0 });
      store.setNotes({ pinned: [existing], others: [] });
      const response = new Subject<UiNote>();
      api.editNote.mockReturnValue(response);
      const content = doc('Changed');
      service.updateNote(existing, '', content);

      expect(api.editNote).toHaveBeenCalledWith(1, { title: '', content });
      expect(store.findNote(1)).toMatchObject({ title: null, content, loading: true });

      response.next(note(1, { title: null, content, updatedAt: '2026-12-11T12:00:00.000Z' }));
      expect(store.findNote(1)).toMatchObject({
        title: null,
        content,
        pinned: true,
        position: 0,
        updatedAt: '2026-12-11T12:00:00.000Z',
      });
      expect(store.findNote(1)?.loading).toBeUndefined();
    });

    it('rolls back and shows an error on failure', () => {
      const existing = note(1);
      store.setNotes({ pinned: [], others: [existing] });
      api.editNote.mockReturnValue(throwError(() => new Error('x')));
      service.updateNote(existing, 'Changed', doc('Changed'));
      expect(store.findNote(1)).toMatchObject({
        title: 'Note 1',
        content: existing.content,
        loading: false,
      });
      expect(notifications.open).toHaveBeenCalledWith(
        'Nie udało się zapisać zmian w notatce.',
        expect.anything(),
      );
    });
  });

  describe('removeNote', () => {
    it('schedules an undoable removal', () => {
      const existing = note(1, { pinned: true, position: 0 });
      store.setNotes({ pinned: [existing, note(2, { pinned: true, position: 1 })], others: [] });
      service.removeNote(existing);

      const removal = scheduled();
      expect(removal.message).toBe('Usunięto notatkę: Note 1');

      removal.hide();
      expect(store.pinned().map((e) => e.id)).toEqual([2]);

      removal.restore();
      expect(store.pinned().map((e) => e.id)).toEqual([1, 2]);

      removal.hide();
      removal.commit().subscribe();
      expect(api.removeNote).toHaveBeenCalledWith(1);
      expect(store.findNote(1)).toBeUndefined();
    });

    it('uses a placeholder for notes without a title', () => {
      service.removeNote(note(1, { title: null }));
      expect(scheduled().message).toBe('Usunięto notatkę: bez tytułu');
    });

    it('restores the note without the loading flag', () => {
      service.removeNote(note(1, { loading: true }));
      scheduled().restore();
      expect(store.findNote(1)?.loading).toBe(false);
    });
  });

  describe('togglePinned', () => {
    it('pins optimistically and calls the api', () => {
      store.setNotes({ pinned: [], others: [note(1)] });
      service.togglePinned(store.findNote(1)!);
      expect(store.findNote(1)).toMatchObject({ pinned: true, position: 0 });
      expect(api.updatePinned).toHaveBeenCalledWith(1, { isPinned: true });
    });

    it('unpins a pinned note', () => {
      store.setNotes({ pinned: [note(1, { pinned: true, position: 0 })], others: [] });
      service.togglePinned(store.findNote(1)!);
      expect(store.findNote(1)).toMatchObject({ pinned: false, position: null });
      expect(api.updatePinned).toHaveBeenCalledWith(1, { isPinned: false });
    });

    it('reloads notes and shows an error on failure', () => {
      store.setNotes({ pinned: [], others: [note(1)] });
      api.updatePinned.mockReturnValue(throwError(() => new Error('x')));
      api.getNotes.mockReturnValue(of({ pinned: [], others: [note(1)] }));
      service.togglePinned(store.findNote(1)!);
      expect(api.getNotes).toHaveBeenCalled();
      expect(store.findNote(1)?.pinned).toBe(false);
      expect(notifications.open).toHaveBeenCalledWith(
        'Nie udało się zmienić przypięcia notatki.',
        expect.anything(),
      );
    });
  });

  describe('recovery after a failed request', () => {
    it('flushes pending removals before reloading', () => {
      store.setNotes({ pinned: [], others: [note(1)] });
      api.updatePinned.mockReturnValue(throwError(() => new Error('x')));
      service.togglePinned(store.findNote(1)!);
      expect(undoRemove.flush).toHaveBeenCalledTimes(1);
      expect(undoRemove.flush.mock.invocationCallOrder[0]).toBeLessThan(
        api.getNotes.mock.invocationCallOrder[0],
      );
    });

    it('keeps temporary and saving notes after reloading', () => {
      store.setNotes({ pinned: [], others: [note(1), note(2)] });
      api.addNote.mockReturnValue(new Subject());
      api.editNote.mockReturnValue(new Subject());
      service.createNote('Draft', doc('Unsaved'), false);
      service.updateNote(store.findNote(2)!, 'Saving', doc('Saving'));
      const tempId = store.notes().find((e) => e.id < 0)!.id;

      api.updatePinned.mockReturnValue(throwError(() => new Error('x')));
      api.getNotes.mockReturnValue(of({ pinned: [], others: [note(1), note(2), note(3)] }));
      service.togglePinned(store.findNote(1)!);

      expect(
        store
          .notes()
          .map((e) => e.id)
          .sort((a, b) => a - b),
      ).toEqual([tempId, 1, 2, 3]);
      expect(store.findNote(tempId)).toMatchObject({ title: 'Draft', loading: true });
      expect(store.findNote(2)).toMatchObject({ title: 'Saving', loading: true });
      expect(store.findNote(1)?.pinned).toBe(false);
    });

    it('keeps a temporary pinned note first after reloading', () => {
      store.setNotes({
        pinned: [note(1, { pinned: true, position: 0 }), note(2, { pinned: true, position: 1 })],
        others: [],
      });
      api.addNote.mockReturnValue(new Subject());
      service.createNote('Draft', doc('Unsaved'), true);
      const tempId = store.pinned()[0].id;

      api.updatePinned.mockReturnValue(throwError(() => new Error('x')));
      api.getNotes.mockReturnValue(
        of({
          pinned: [note(1, { pinned: true, position: 0 }), note(2, { pinned: true, position: 1 })],
          others: [],
        }),
      );
      service.togglePinned(store.findNote(2)!);

      expect(store.pinned().map((e) => e.id)).toEqual([tempId, 1, 2]);
      expect(store.pinned().map((e) => e.position)).toEqual([0, 1, 2]);
    });

    it('does not duplicate a note when POST completes before GET', () => {
      store.setNotes({ pinned: [], others: [note(1)] });
      const post = new Subject<UiNote>();
      api.addNote.mockReturnValue(post);
      service.createNote('Draft', doc('Unsaved'), false);

      const reload = new Subject<UiNotes>();
      api.updatePinned.mockReturnValue(throwError(() => new Error('x')));
      api.getNotes.mockReturnValue(reload);
      service.togglePinned(store.findNote(1)!);

      post.next(note(10, { title: 'Draft', content: doc('Unsaved') }));
      post.complete();
      reload.next({ pinned: [], others: [note(1), note(10, { title: 'Draft', content: doc('Unsaved') })] });
      reload.complete();

      expect(
        store
          .notes()
          .map((e) => e.id)
          .sort((a, b) => a - b),
      ).toEqual([1, 10]);
      expect(store.notes().some((e) => e.loading)).toBe(false);
    });

    it('shows an error when reloading fails', () => {
      store.setNotes({ pinned: [], others: [note(1)] });
      api.updatePinned.mockReturnValue(throwError(() => new Error('x')));
      api.getNotes.mockReturnValue(throwError(() => new Error('y')));
      service.togglePinned(store.findNote(1)!);
      expect(notifications.open).toHaveBeenCalledWith('Nie udało się odświeżyć notatek.', expect.anything());
    });
  });

  describe('moveNote', () => {
    beforeEach(() => {
      store.setNotes({
        pinned: [note(1, { pinned: true, position: 0 }), note(2, { pinned: true, position: 1 })],
        others: [],
      });
    });

    it('moves optimistically and calls the api', () => {
      service.moveNote(2, 0);
      expect(store.pinned().map((e) => e.id)).toEqual([2, 1]);
      expect(api.moveNote).toHaveBeenCalledWith(2, { index: 0 });
    });

    it('reloads notes and shows an error on failure', () => {
      api.moveNote.mockReturnValue(throwError(() => new Error('x')));
      api.getNotes.mockReturnValue(
        of({
          pinned: [note(1, { pinned: true, position: 0 }), note(2, { pinned: true, position: 1 })],
          others: [],
        }),
      );
      service.moveNote(2, 0);
      expect(store.pinned().map((e) => e.id)).toEqual([1, 2]);
      expect(notifications.open).toHaveBeenCalledWith(
        'Nie udało się zmienić kolejności notatek.',
        expect.anything(),
      );
    });
  });

  describe('saveOnClose', () => {
    beforeEach(() => {
      api.addNote.mockReturnValue(new Subject());
      api.editNote.mockReturnValue(new Subject());
    });

    it('does not save a new empty note', () => {
      service.saveOnClose({ note: null, title: '   ', content: EMPTY_NOTE_CONTENT, pinned: true });
      expect(api.addNote).not.toHaveBeenCalled();
      expect(store.isEmpty()).toBe(true);
    });

    it('creates a new note with a trimmed title', () => {
      const content = doc('Milk');
      service.saveOnClose({ note: null, title: '  Shopping  ', content, pinned: true });
      expect(api.addNote).toHaveBeenCalledWith({ title: 'Shopping', content, pinned: true });
    });

    it('creates a new note with only a title', () => {
      service.saveOnClose({ note: null, title: 'Title', content: EMPTY_NOTE_CONTENT, pinned: false });
      expect(api.addNote).toHaveBeenCalledWith({
        title: 'Title',
        content: EMPTY_NOTE_CONTENT,
        pinned: false,
      });
    });

    it('does nothing for an unchanged note', () => {
      const existing = note(1);
      store.setNotes({ pinned: [], others: [existing] });
      service.saveOnClose({
        note: existing,
        title: ' Note 1 ',
        content: structuredClone(existing.content),
        pinned: false,
      });
      expect(api.editNote).not.toHaveBeenCalled();
      expect(undoRemove.schedule).not.toHaveBeenCalled();
    });

    it('does nothing when content differs only in key order', () => {
      const existing = note(1, {
        content: {
          type: 'doc',
          content: [{ type: 'heading', attrs: { level: 3 }, content: [{ type: 'text', text: 'A' }] }],
        },
      });
      store.setNotes({ pinned: [], others: [existing] });
      service.saveOnClose({
        note: existing,
        title: 'Note 1',
        content: {
          content: [{ content: [{ text: 'A', type: 'text' }], attrs: { level: 3 }, type: 'heading' }],
          type: 'doc',
        },
        pinned: false,
      });
      expect(api.editNote).not.toHaveBeenCalled();
      expect(undoRemove.schedule).not.toHaveBeenCalled();
    });

    it('treats an empty title as equal to a missing one', () => {
      const existing = note(1, { title: null });
      store.setNotes({ pinned: [], others: [existing] });
      service.saveOnClose({ note: existing, title: '', content: existing.content, pinned: false });
      expect(api.editNote).not.toHaveBeenCalled();
    });

    it('updates a changed note', () => {
      const existing = note(1);
      store.setNotes({ pinned: [], others: [existing] });
      const content = doc('Changed');
      service.saveOnClose({ note: existing, title: 'Note 1', content, pinned: false });
      expect(api.editNote).toHaveBeenCalledWith(1, { title: 'Note 1', content });
    });

    it('compares with the current store state', () => {
      const existing = note(1);
      store.setNotes({ pinned: [], others: [{ ...existing, title: 'Renamed elsewhere' }] });
      service.saveOnClose({
        note: existing,
        title: 'Renamed elsewhere',
        content: existing.content,
        pinned: false,
      });
      expect(api.editNote).not.toHaveBeenCalled();
    });

    it('removes a note cleared to empty with undo', () => {
      const existing = note(1);
      store.setNotes({ pinned: [], others: [existing] });
      service.saveOnClose({ note: existing, title: ' ', content: EMPTY_NOTE_CONTENT, pinned: false });
      expect(api.editNote).not.toHaveBeenCalled();
      expect(undoRemove.schedule).toHaveBeenCalledTimes(1);
      expect(scheduled().message).toBe('Usunięto notatkę: Note 1');
    });

    it('does nothing when the note no longer exists', () => {
      service.saveOnClose({ note: note(1), title: 'Changed', content: doc('Changed'), pinned: false });
      expect(api.editNote).not.toHaveBeenCalled();
      expect(undoRemove.schedule).not.toHaveBeenCalled();
    });
  });
});
