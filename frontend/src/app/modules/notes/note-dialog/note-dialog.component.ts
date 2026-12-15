import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TuiButton, TuiDialogContext } from '@taiga-ui/core';
import { injectContext } from '@taiga-ui/polymorpheus';
import { NoteEditorComponent } from '../note-editor/note-editor.component';
import { NotesService } from '../notes.service';
import { NotesStore } from '../notes.store';
import { EMPTY_NOTE_CONTENT, NoteContent, UiNote } from '../notes.models';
import { CapitalizeInputMaskDirective } from '../../../shared/directives/capitalize-input-mask/capitalize-input-mask.directive';

export interface NoteDialogData {
  note: UiNote | null;
}

@Component({
  selector: 'fa-note-dialog',
  imports: [ReactiveFormsModule, TuiButton, NoteEditorComponent, CapitalizeInputMaskDirective],
  templateUrl: './note-dialog.component.html',
  host: {
    class: 'flex flex-1 flex-col',
  },
})
export class NoteDialogComponent {
  private context = injectContext<TuiDialogContext<void, NoteDialogData>>();
  private service = inject(NotesService);
  private store = inject(NotesStore);

  readonly note = this.context.data.note;

  title = new FormControl(this.note?.title ?? '', { nonNullable: true });
  content = signal<NoteContent>(this.note?.content ?? EMPTY_NOTE_CONTENT);

  private newPinned = signal(false);
  private removed = false;

  pinned = computed(() => {
    const note = this.note;
    return note ? !!this.store.notes().find((e) => e.id === note.id)?.pinned : this.newPinned();
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      if (this.removed) {
        return;
      }
      this.service.saveOnClose({
        note: this.note,
        title: this.title.getRawValue(),
        content: this.content(),
        pinned: this.newPinned(),
      });
    });
  }

  togglePinned(): void {
    const note = this.note && this.store.findNote(this.note.id);
    if (note) {
      this.service.togglePinned(note);
    } else if (!this.note) {
      this.newPinned.update((value) => !value);
    }
  }

  remove(): void {
    const note = this.note && this.store.findNote(this.note.id);
    if (!note) {
      return;
    }
    this.removed = true;
    this.service.removeNote(note);
    this.context.completeWith();
  }

  close(): void {
    this.context.completeWith();
  }
}
