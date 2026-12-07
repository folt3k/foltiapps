import { Component, inject } from '@angular/core';
import { TuiButton, TuiDialogService } from '@taiga-ui/core';
import { PolymorpheusComponent } from '@taiga-ui/polymorpheus';
import { TodoListAddSectionDialogComponent } from './add-section-dialog/add-section-dialog.component';

const ADD_SECTION_DIALOG = new PolymorpheusComponent(TodoListAddSectionDialogComponent);

@Component({
  selector: 'fa-todo-list-add-section',
  imports: [TuiButton],
  templateUrl: './add-section.component.html',
})
export class TodoListAddSectionComponent {
  private dialogs = inject(TuiDialogService);

  open(): void {
    this.dialogs.open<void>(ADD_SECTION_DIALOG, { label: 'Nowa sekcja', size: 's' }).subscribe();
  }
}
