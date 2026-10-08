import { Component, inject, signal } from '@angular/core';
import { TuiButton } from '@taiga-ui/core';
import { ExpenserListItemComponent } from './item/item.component';
import { ExpenserListAddItemComponent } from './add-item/add-item.component';
import { ExpenserStore } from '../expenser.store';

@Component({
  selector: 'fa-expenser-list',
  imports: [ExpenserListItemComponent, ExpenserListAddItemComponent, TuiButton],
  templateUrl: './list.component.html',
})
export class ExpenserListComponent {
  adding = signal(false);

  store = inject(ExpenserStore);
}
