import { Component, inject, OnInit, signal, viewChild } from '@angular/core';
import { TuiButton, TuiIcon } from '@taiga-ui/core';
import { NotesService } from './notes.service';
import { NotesStore } from './notes.store';
import { NotesDialogService } from './notes-dialog.service';
import { NotesToolbarComponent } from './notes-toolbar/notes-toolbar.component';
import { NoteMovedEvent, NotesGridComponent } from './notes-grid/notes-grid.component';
import { NotesSkeletonComponent } from './skeleton/skeleton.component';

@Component({
  selector: 'fa-notes',
  imports: [TuiButton, TuiIcon, NotesToolbarComponent, NotesGridComponent, NotesSkeletonComponent],
  templateUrl: './notes.container.html',
})
export class NotesContainer implements OnInit {
  private service = inject(NotesService);
  private dialog = inject(NotesDialogService);
  public store = inject(NotesStore);

  loadError = signal(false);

  private toolbar = viewChild(NotesToolbarComponent);

  ngOnInit(): void {
    this.store.setQuery('');
    this.load();
  }

  load(): void {
    this.loadError.set(false);
    this.service.loadNotes().subscribe({
      next: () => {
        this.store.setInitialized();
      },
      error: () => {
        this.loadError.set(true);
      },
    });
  }

  add(): void {
    this.dialog.open(null);
  }

  move(event: NoteMovedEvent): void {
    this.service.moveNote(event.id, event.index);
  }

  clearSearch(): void {
    this.toolbar()?.clear(true);
  }
}
