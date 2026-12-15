import { Component, computed, inject, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CdkDrag } from '@angular/cdk/drag-drop';
import { TuiButton } from '@taiga-ui/core';
import { NoteContentComponent } from '../note-content/note-content.component';
import { NotesService } from '../notes.service';
import { NotesDialogService } from '../notes-dialog.service';
import { UiNote } from '../notes.models';
import { noteLabel } from '../notes.utils';

@Component({
  selector: 'fa-note-card',
  imports: [TuiButton, NoteContentComponent],
  templateUrl: './note-card.component.html',
  host: {
    class: 'block',
  },
})
export class NoteCardComponent {
  note = input.required<UiNote>();

  label = computed(() => noteLabel(this.note()));

  private service = inject(NotesService);
  private dialog = inject(NotesDialogService);
  private drag = inject(CdkDrag, { optional: true });
  private dragged = false;

  constructor() {
    this.drag?.started.pipe(takeUntilDestroyed()).subscribe(() => {
      this.dragged = true;
    });
    this.drag?.ended.pipe(takeUntilDestroyed()).subscribe(() => {
      setTimeout(() => {
        this.dragged = false;
      });
    });
  }

  open(): void {
    if (this.dragged || this.note().loading) {
      return;
    }
    this.dialog.open(this.note());
  }

  togglePinned(): void {
    this.service.togglePinned(this.note());
  }

  remove(): void {
    this.service.removeNote(this.note());
  }
}
