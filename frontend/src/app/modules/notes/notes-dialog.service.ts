import { inject, Service } from '@angular/core';
import { TUI_BREAKPOINT, TuiDialogService } from '@taiga-ui/core';
import { PolymorpheusComponent } from '@taiga-ui/polymorpheus';
import { NoteDialogComponent, NoteDialogData } from './note-dialog/note-dialog.component';
import { UiNote } from './notes.models';

const NOTE_DIALOG = new PolymorpheusComponent(NoteDialogComponent);

@Service()
export class NotesDialogService {
  private dialogs = inject(TuiDialogService);
  private breakpoint = inject(TUI_BREAKPOINT);

  open(note: UiNote | null): void {
    const data: NoteDialogData = { note };
    const mobile = this.breakpoint() === 'mobile';
    this.dialogs
      .open<void>(NOTE_DIALOG, {
        size: 'm',
        appearance: mobile ? 'fullscreen notes' : 'taiga notes',
        dismissible: true,
        closable: !mobile,
        data,
      })
      .subscribe();
  }
}
