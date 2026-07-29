import { Component, inject } from '@angular/core';
import { ExpenserListItemComponent } from './item/item.component';
import { ExpenserStore } from '../expenser.store';

@Component({
  selector: 'fa-expenser-list',
  imports: [ExpenserListItemComponent],
  templateUrl: './list.component.html',
})
export class ExpenserListComponent {
  store = inject(ExpenserStore);
}
