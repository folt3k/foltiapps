import { computed, Service, signal } from '@angular/core';
import { UiNotes } from './notes-api.service';
import { UiNote } from './notes.models';
import { matchesQuery, noteContentToText, normalizeSearchText } from './notes.utils';

@Service()
export class NotesStore {
  private _notes = signal<UiNote[]>([]);
  private _initialized = signal(false);
  private _query = signal('');

  notes = this._notes.asReadonly();
  initialized = this._initialized.asReadonly();
  query = this._query.asReadonly();

  pinned = computed(() =>
    this._notes()
      .filter((e) => e.pinned)
      .sort((a, b) => this.byPosition(a, b)),
  );
  others = computed(() =>
    this._notes()
      .filter((e) => !e.pinned)
      .sort((a, b) => this.byNewest(a, b)),
  );

  private searchIndex = computed(
    () =>
      new Map(
        this._notes().map((e) => [
          e.id,
          normalizeSearchText(`${e.title ?? ''} ${noteContentToText(e.content)}`),
        ]),
      ),
  );

  normalizedQuery = computed(() => normalizeSearchText(this._query().trim()));
  searching = computed(() => this.normalizedQuery().length > 0);

  filteredPinned = computed(() => this.filter(this.pinned()));
  filteredOthers = computed(() => this.filter(this.others()));
  resultCount = computed(() => this.filteredPinned().length + this.filteredOthers().length);

  isEmpty = computed(() => this._notes().length === 0);
  noResults = computed(() => !this.isEmpty() && this.resultCount() === 0);

  setInitialized(): void {
    this._initialized.set(true);
  }

  setQuery(query: string): void {
    this._query.set(query);
  }

  findNote(noteId: number): UiNote | undefined {
    return this._notes().find((e) => e.id === noteId);
  }

  setNotes(notes: UiNotes): void {
    this._notes.set([...notes.pinned, ...notes.others]);
  }

  addNote(note: UiNote): void {
    this._notes.update((curr) =>
      note.pinned ? this.arrange(curr, [note, ...this.sortedPinned(curr)]) : [...curr, note],
    );
  }

  insertNote(note: UiNote): void {
    this._notes.update((curr) => {
      const rest = curr.filter((e) => e.id !== note.id);
      return note.pinned
        ? this.arrange(rest, this.insertAt(this.sortedPinned(rest), note, note.position ?? 0))
        : [...rest, note];
    });
  }

  replaceNote(noteId: number, note: UiNote): void {
    this._notes.update((curr) =>
      curr.map((e) => (e.id === noteId ? { ...note, pinned: e.pinned, position: e.position } : e)),
    );
  }

  editNote(noteId: number, changes: Partial<UiNote>): void {
    this._notes.update((curr) => curr.map((e) => (e.id === noteId ? { ...e, ...changes } : e)));
  }

  removeNote(noteId: number): void {
    this._notes.update((curr) => {
      const rest = curr.filter((e) => e.id !== noteId);
      return this.arrange(rest, this.sortedPinned(rest));
    });
  }

  setPinned(noteId: number, pinned: boolean): void {
    this._notes.update((curr) => {
      const note = curr.find((e) => e.id === noteId);
      if (!note || note.pinned === pinned) {
        return curr;
      }
      const rest = curr.filter((e) => e.id !== noteId);
      const restPinned = this.sortedPinned(rest);
      return pinned
        ? this.arrange(rest, [note, ...restPinned])
        : [...this.arrange(rest, restPinned), { ...note, pinned: false, position: null }];
    });
  }

  moveNote(noteId: number, index: number): void {
    this._notes.update((curr) => {
      const note = curr.find((e) => e.id === noteId);
      if (!note?.pinned) {
        return curr;
      }
      const rest = curr.filter((e) => e.id !== noteId);
      return this.arrange(rest, this.insertAt(this.sortedPinned(rest), note, index));
    });
  }

  private sortedPinned(notes: UiNote[]): UiNote[] {
    return notes.filter((e) => e.pinned).sort((a, b) => this.byPosition(a, b));
  }

  private filter(notes: UiNote[]): UiNote[] {
    const query = this.normalizedQuery();
    if (!query) {
      return notes;
    }
    const index = this.searchIndex();
    return notes.filter((e) => matchesQuery(index.get(e.id) ?? '', query));
  }

  private byPosition(a: UiNote, b: UiNote): number {
    return (a.position ?? 0) - (b.position ?? 0) || a.id - b.id;
  }

  private byNewest(a: UiNote, b: UiNote): number {
    return Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id - a.id;
  }

  private renumber(pinned: UiNote[]): UiNote[] {
    return pinned.map((e, i) => ({ ...e, pinned: true, position: i }));
  }

  private insertAt(list: UiNote[], note: UiNote, index: number): UiNote[] {
    const next = [...list];
    next.splice(Math.max(0, Math.min(index, next.length)), 0, note);
    return next;
  }

  private arrange(notes: UiNote[], pinned: UiNote[]): UiNote[] {
    const pinnedIds = new Set(pinned.map((e) => e.id));
    return [...this.renumber(pinned), ...notes.filter((e) => !pinnedIds.has(e.id) && !e.pinned)];
  }
}
