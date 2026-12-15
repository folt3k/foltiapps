import { TestBed } from '@angular/core/testing';
import { NotesStore } from './notes.store';
import { NoteContent, UiNote } from './notes.models';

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
    createdAt: `2026-12-0${id}T10:00:00Z`,
    updatedAt: `2026-12-0${id}T10:00:00Z`,
    ...overrides,
  };
};

const pinned = (id: number, position: number): UiNote => note(id, { pinned: true, position });

describe('NotesStore', () => {
  let store: NotesStore;

  const pinnedIds = () => store.pinned().map((e) => e.id);
  const othersIds = () => store.others().map((e) => e.id);
  const positions = () => store.pinned().map((e) => e.position);

  beforeEach(() => {
    TestBed.configureTestingModule({});
    store = TestBed.inject(NotesStore);
  });

  it('starts empty and not initialized', () => {
    expect(store.notes()).toEqual([]);
    expect(store.initialized()).toBe(false);
    expect(store.isEmpty()).toBe(true);
    expect(store.noResults()).toBe(false);
    store.setInitialized();
    expect(store.initialized()).toBe(true);
  });

  it('sorts pinned by position and others from the newest', () => {
    store.setNotes({
      pinned: [pinned(2, 1), pinned(1, 0)],
      others: [note(3), note(5), note(4, { createdAt: note(5).createdAt })],
    });
    expect(pinnedIds()).toEqual([1, 2]);
    expect(othersIds()).toEqual([5, 4, 3]);
  });

  it('sorts others by time regardless of fractional seconds precision', () => {
    store.setNotes({
      pinned: [],
      others: [
        note(1, { createdAt: '2026-12-01T10:00:00Z' }),
        note(2, { createdAt: '2026-12-01T10:00:00.100Z' }),
        note(3, { createdAt: '2026-12-01T10:00:00.050123Z' }),
        note(4, { createdAt: '2026-12-01T09:59:59.999999Z' }),
      ],
    });
    expect(othersIds()).toEqual([2, 3, 1, 4]);
  });

  it('falls back to id desc for times equal at millisecond precision', () => {
    store.setNotes({
      pinned: [],
      others: [
        note(5, { createdAt: '2026-12-01T10:00:00.1234Z' }),
        note(7, { createdAt: '2026-12-01T10:00:00.123Z' }),
        note(6, { createdAt: '2026-12-01T10:00:00.123000Z' }),
      ],
    });
    expect(othersIds()).toEqual([7, 6, 5]);
  });

  it('findNote returns a note by id', () => {
    store.setNotes({ pinned: [], others: [note(1)] });
    expect(store.findNote(1)?.title).toBe('Note 1');
    expect(store.findNote(2)).toBeUndefined();
  });

  describe('addNote', () => {
    it('adds an unpinned note to others', () => {
      store.setNotes({ pinned: [], others: [note(1)] });
      store.addNote(note(2));
      expect(othersIds()).toEqual([2, 1]);
    });

    it('puts a pinned note first and renumbers the rest', () => {
      store.setNotes({ pinned: [pinned(1, 0), pinned(2, 1)], others: [] });
      store.addNote(note(3, { pinned: true, position: 0 }));
      expect(pinnedIds()).toEqual([3, 1, 2]);
      expect(positions()).toEqual([0, 1, 2]);
    });
  });

  describe('insertNote', () => {
    it('restores a pinned note at its position', () => {
      store.setNotes({ pinned: [pinned(1, 0), pinned(3, 1)], others: [] });
      store.insertNote(pinned(2, 1));
      expect(pinnedIds()).toEqual([1, 2, 3]);
      expect(positions()).toEqual([0, 1, 2]);
    });

    it('clamps the position of a restored pinned note', () => {
      store.setNotes({ pinned: [pinned(1, 0)], others: [] });
      store.insertNote(pinned(2, 7));
      expect(pinnedIds()).toEqual([1, 2]);
      expect(positions()).toEqual([0, 1]);
    });

    it('restores an unpinned note without duplicating it', () => {
      store.setNotes({ pinned: [], others: [note(1), note(2)] });
      store.insertNote(note(2, { title: 'Restored' }));
      expect(store.notes().length).toBe(2);
      expect(store.findNote(2)?.title).toBe('Restored');
    });
  });

  describe('replaceNote', () => {
    it('replaces a temporary note keeping its current pin state', () => {
      store.setNotes({ pinned: [pinned(1, 0)], others: [] });
      store.addNote(note(-1, { pinned: true, position: 0, loading: true }));
      store.replaceNote(-1, note(10, { pinned: true, position: 0 }));
      expect(store.findNote(-1)).toBeUndefined();
      expect(store.findNote(10)?.loading).toBeUndefined();
      expect(pinnedIds()).toEqual([10, 1]);
    });

    it('does not override a pin change made during the request', () => {
      store.setNotes({ pinned: [], others: [note(1)] });
      store.setPinned(1, true);
      store.replaceNote(1, note(1, { title: 'Saved' }));
      expect(store.findNote(1)).toMatchObject({ title: 'Saved', pinned: true, position: 0 });
    });
  });

  it('editNote merges changes into a note', () => {
    store.setNotes({ pinned: [], others: [note(1), note(2)] });
    store.editNote(1, { title: 'Changed', loading: true });
    expect(store.findNote(1)).toMatchObject({ title: 'Changed', loading: true });
    expect(store.findNote(2)?.title).toBe('Note 2');
  });

  it('removeNote removes a note and renumbers pinned', () => {
    store.setNotes({ pinned: [pinned(1, 0), pinned(2, 1), pinned(3, 2)], others: [note(4)] });
    store.removeNote(1);
    expect(pinnedIds()).toEqual([2, 3]);
    expect(positions()).toEqual([0, 1]);
    expect(othersIds()).toEqual([4]);
  });

  describe('setPinned', () => {
    it('pins a note as the first one', () => {
      store.setNotes({ pinned: [pinned(1, 0), pinned(2, 1)], others: [note(3)] });
      store.setPinned(3, true);
      expect(pinnedIds()).toEqual([3, 1, 2]);
      expect(positions()).toEqual([0, 1, 2]);
      expect(othersIds()).toEqual([]);
    });

    it('unpins a note, clears its position and renumbers the rest', () => {
      store.setNotes({ pinned: [pinned(1, 0), pinned(2, 1), pinned(3, 2)], others: [] });
      store.setPinned(2, false);
      expect(pinnedIds()).toEqual([1, 3]);
      expect(positions()).toEqual([0, 1]);
      expect(store.findNote(2)).toMatchObject({ pinned: false, position: null });
      expect(othersIds()).toEqual([2]);
    });

    it('ignores unchanged state and unknown notes', () => {
      store.setNotes({ pinned: [pinned(1, 0)], others: [] });
      const before = store.notes();
      store.setPinned(1, true);
      store.setPinned(9, true);
      expect(store.notes()).toBe(before);
    });
  });

  describe('moveNote', () => {
    beforeEach(() => {
      store.setNotes({ pinned: [pinned(1, 0), pinned(2, 1), pinned(3, 2)], others: [note(4)] });
    });

    it('moves a pinned note to the index', () => {
      store.moveNote(3, 0);
      expect(pinnedIds()).toEqual([3, 1, 2]);
      expect(positions()).toEqual([0, 1, 2]);
      store.moveNote(3, 1);
      expect(pinnedIds()).toEqual([1, 3, 2]);
    });

    it('clamps the index', () => {
      store.moveNote(1, 10);
      expect(pinnedIds()).toEqual([2, 3, 1]);
      store.moveNote(1, -3);
      expect(pinnedIds()).toEqual([1, 2, 3]);
    });

    it('ignores unpinned notes', () => {
      const before = store.notes();
      store.moveNote(4, 0);
      store.moveNote(9, 0);
      expect(store.notes()).toBe(before);
    });
  });

  describe('search', () => {
    beforeEach(() => {
      store.setNotes({
        pinned: [note(1, { pinned: true, position: 0, title: 'Zakupy', content: doc('Mleko i chleb') })],
        others: [
          note(2, { title: null, content: doc('Żółta łódź') }),
          note(3, { title: 'Praca', content: doc('Raport kwartalny') }),
        ],
      });
    });

    it('returns everything without a query', () => {
      expect(store.searching()).toBe(false);
      expect(store.filteredPinned().map((e) => e.id)).toEqual([1]);
      expect(store.filteredOthers().map((e) => e.id)).toEqual([3, 2]);
      expect(store.resultCount()).toBe(3);
    });

    it('treats a blank query as no search', () => {
      store.setQuery('   ');
      expect(store.searching()).toBe(false);
      expect(store.resultCount()).toBe(3);
    });

    it('searches title and content ignoring case and diacritics', () => {
      store.setQuery('ZAKUPY');
      expect(store.searching()).toBe(true);
      expect(store.filteredPinned().map((e) => e.id)).toEqual([1]);
      expect(store.filteredOthers()).toEqual([]);

      store.setQuery('zolta lodz');
      expect(store.filteredPinned()).toEqual([]);
      expect(store.filteredOthers().map((e) => e.id)).toEqual([2]);
    });

    it('requires all words, also across title and content', () => {
      store.setQuery('praca raport');
      expect(store.filteredOthers().map((e) => e.id)).toEqual([3]);
      store.setQuery('praca mleko');
      expect(store.resultCount()).toBe(0);
    });

    it('reports no results only when notes exist', () => {
      store.setQuery('xyz');
      expect(store.noResults()).toBe(true);
      store.setNotes({ pinned: [], others: [] });
      expect(store.noResults()).toBe(false);
      expect(store.isEmpty()).toBe(true);
    });

    it('finds words split by formatting marks', () => {
      store.editNote(3, {
        content: {
          type: 'doc',
          content: [
            {
              type: 'paragraph',
              content: [
                { type: 'text', text: 'Ko', marks: [{ type: 'bold' }] },
                { type: 'text', text: 't' },
              ],
            },
          ],
        },
      });
      store.setQuery('kot');
      expect(store.filteredOthers().map((e) => e.id)).toEqual([3]);
    });

    it('updates results after a note is edited', () => {
      store.setQuery('nowy');
      expect(store.resultCount()).toBe(0);
      store.editNote(3, { content: doc('Nowy raport') });
      expect(store.filteredOthers().map((e) => e.id)).toEqual([3]);
    });
  });
});
