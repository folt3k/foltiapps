import { Component, inject, input, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TuiButton, TuiDataList, TuiDropdown, TuiIcon } from '@taiga-ui/core';
import { ExpenserListEditItemComponent } from './edit-item/edit-item.component';
import { UiExpenserItem } from '../../expenser.store';
import { ExpenserService } from '../../expenser.service';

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

  private expenserService = inject(ExpenserService);

  startEdit(): void {
    this.editing.set(true);
  }

  toggleDone(): void {
    this.expenserService.updateItemDoneStatus(this.expense().id, !this.expense().done).subscribe();
  }

  remove(): void {
    this.expenserService.removeItem(this.expense().id).subscribe();
  }
}
