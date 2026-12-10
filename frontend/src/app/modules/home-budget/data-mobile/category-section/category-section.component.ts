import { Component, computed, ElementRef, inject, input, viewChild } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { TuiIcon } from '@taiga-ui/core';
import { TuiAccordion } from '@taiga-ui/kit';
import { HomeBudgetColumn, HomeBudgetStore } from '../../home-budget.store';
import { HomeBudgetItemComponent } from '../../data-desktop/item/item.component';
import { HomeBudgetAddItemComponent } from '../../data-desktop/add-item/add-item.component';

@Component({
  selector: 'fa-home-budget-category-section',
  imports: [DecimalPipe, TuiIcon, TuiAccordion, HomeBudgetItemComponent, HomeBudgetAddItemComponent],
  templateUrl: './category-section.component.html',
  host: {
    class: 'block',
  },
})
export class HomeBudgetCategorySectionComponent {
  column = input.required<HomeBudgetColumn>();

  store = inject(HomeBudgetStore);

  buttonId = computed(() => `home-budget-section-${this.column().category}-button`);
  descId = computed(() => `home-budget-section-${this.column().category}-desc`);

  toggleEl = viewChild<ElementRef<HTMLButtonElement>>('toggleEl');

  focusToggle(): void {
    this.toggleEl()?.nativeElement.focus();
  }
}
