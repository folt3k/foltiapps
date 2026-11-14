import { Component, inject } from '@angular/core';
import { ShoppingListStore } from '../shopping-list.store';
import { ShoppingListItemComponent } from './item/item.component';
import { ShoppingListCategoryGroupComponent } from './category-group/category-group.component';

@Component({
  selector: 'fa-shopping-list-list',
  imports: [ShoppingListItemComponent, ShoppingListCategoryGroupComponent],
  templateUrl: './list.component.html',
})
export class ShoppingListListComponent {
  store = inject(ShoppingListStore);
}
