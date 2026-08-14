import { Component, input, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TuiButton, TuiDataList, TuiDropdown, TuiIcon } from '@taiga-ui/core';
import { ExpenserListEditItemComponent } from './edit-item/edit-item.component';
import { UiExpenserItem } from '../../expenser.store';

@Component({
  selector: 'fa-expenser-list-item',
  imports: [
    DecimalPipe,
    ReactiveFormsModule,
    TuiButton,
    TuiDropdown,
    TuiDataList,
    TuiIcon,
    FormsModule,
    ExpenserListEditItemComponent,
  ],
  templateUrl: './item.component.html',
})
export class ExpenserListItemComponent {
  expense = input.required<UiExpenserItem>();
  index = input.required<number>();

  editing = signal(false);
  isEditMenuOpen = signal(false);

  startEdit(): void {
    this.editing.set(true);
  }
}
