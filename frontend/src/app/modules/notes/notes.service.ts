import { inject, Service } from '@angular/core';
import { finalize, Observable, tap } from 'rxjs';
import { TuiNotificationService } from '@taiga-ui/core';
import { NotesApiService, UiNotes } from './notes-api.service';
import { NotesStore } from './notes.store';
import { NoteContent, NoteDraft, UiNote } from './notes.models';
import { isNoteEmpty, isSameNoteContent } from './notes.utils';
import { UndoRemoveService } from '../../shared/services/undo-remove.service';
import { nextTempId } from '../../shared/utils/temp-id';

@Service()
export class NotesService {
  private apiService = inject(NotesApiService);
  private store = inject(NotesStore);
  private undoRemove = inject(UndoRemoveService);
  private notifications = inject(TuiNotificationService);
  private inFlight = new Set<number>();

  loadNotes(): Observable<UiNotes> {
    return this.apiService.getNotes().pipe(
      tap((notes) => {
        this.store.setNotes(notes);
      }),
    );
  }

  createNote(title: string, content: NoteContent, pinned: boolean): void {
    const tempId = nextTempId();
    const now = new Date().toISOString();
    this.store.addNote({
      id: tempId,
      title: title || null,
      content,
      pinned,
      position: pinned ? 0 : null,
      createdAt: now,
      updatedAt: now,
      loading: true,
    });
    this.inFlight.add(tempId);
    this.apiService
      .addNote({ title, content, pinned })
      .pipe(finalize(() => this.inFlight.delete(tempId)))
      .subscribe({
        next: (note) => this.store.replaceNote(tempId, note),
        error: () => {
          this.store.removeNote(tempId);
          this.showError('Nie udało się zapisać notatki.');
        },
      });
  }

  updateNote(note: UiNote, title: string, content: NoteContent): void {
    const previous = { title: note.title, content: note.content, updatedAt: note.updatedAt, loading: false };
    this.store.editNote(note.id, { title: title || null, content, loading: true });
    this.inFlight.add(note.id);
    this.apiService
      .editNote(note.id, { title, content })
      .pipe(finalize(() => this.inFlight.delete(note.id)))
      .subscribe({
        next: (saved) => this.store.replaceNote(note.id, saved),
        error: () => {
          this.store.editNote(note.id, previous);
          this.showError('Nie udało się zapisać zmian w notatce.');
        },
      });
  }

  removeNote(note: UiNote): void {
    this.undoRemove.schedule({
      message: `Usunięto notatkę: ${note.title || 'bez tytułu'}`,
      hide: () => this.store.removeNote(note.id),
      restore: () => this.store.insertNote({ ...note, loading: false }),
      commit: () => this.apiService.removeNote(note.id).pipe(tap(() => this.store.removeNote(note.id))),
    });
  }

  togglePinned(note: UiNote): void {
    const isPinned = !note.pinned;
    this.store.setPinned(note.id, isPinned);
    this.apiService.updatePinned(note.id, { isPinned }).subscribe({
      error: () => this.recover('Nie udało się zmienić przypięcia notatki.'),
    });
  }

  moveNote(noteId: number, index: number): void {
    this.store.moveNote(noteId, index);
    this.apiService.moveNote(noteId, { index }).subscribe({
      error: () => this.recover('Nie udało się zmienić kolejności notatek.'),
    });
  }

  saveOnClose(draft: NoteDraft): void {
    const title = draft.title.trim();
    const empty = isNoteEmpty(title, draft.content);

    if (!draft.note) {
      if (!empty) {
        this.createNote(title, draft.content, draft.pinned);
      }
      return;
    }

    const note = this.store.findNote(draft.note.id);
    if (!note) {
      return;
    }
    const unchanged = title === (note.title ?? '') && isSameNoteContent(draft.content, note.content);
    if (unchanged) {
      return;
    }
    if (empty) {
      this.removeNote(note);
      return;
    }
    this.updateNote(note, title, draft.content);
  }

  private recover(message: string): void {
    this.showError(message);
    this.undoRemove.flush();
    const pending = this.store.notes().filter((e) => e.loading || e.id < 0);
    this.loadNotes().subscribe({
      next: () => pending.filter((e) => this.inFlight.has(e.id)).forEach((e) => this.store.insertNote(e)),
      error: () => this.showError('Nie udało się odświeżyć notatek.'),
    });
  }

  private showError(message: string): void {
    this.notifications.open(message, { label: 'Błąd', appearance: 'negative' }).subscribe();
  }
}
