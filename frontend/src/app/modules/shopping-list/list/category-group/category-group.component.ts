import { Component, computed, input } from '@angular/core';
import { ShoppingCategory } from '@api';
import { UiShoppingListItem } from '../../shopping-list.store';
import { SHOPPING_CATEGORY_META } from '../../shopping-list.models';
import { ShoppingListItemComponent } from '../item/item.component';

@Component({
  selector: 'fa-shopping-list-category-group',
  imports: [ShoppingListItemComponent],
  templateUrl: './category-group.component.html',
})
export class ShoppingListCategoryGroupComponent {
  category = input<ShoppingCategory | null>(null);
  items = input.required<UiShoppingListItem[]>();

  meta = computed(() => {
    const category = this.category();
    return category ? SHOPPING_CATEGORY_META[category] : { label: 'Zakończone', icon: '✅' };
  });
}
