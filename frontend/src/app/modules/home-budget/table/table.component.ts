import { Component, ElementRef, inject, viewChild } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { TuiIcon } from '@taiga-ui/core';
import { HomeBudgetStore } from '../home-budget.store';
import { HomeBudgetItemComponent } from './item/item.component';
import { HomeBudgetAddItemComponent } from './add-item/add-item.component';

@Component({
  selector: 'fa-home-budget-table',
  imports: [DecimalPipe, TuiIcon, HomeBudgetItemComponent, HomeBudgetAddItemComponent],
  templateUrl: './table.component.html',
})
export class HomeBudgetTableComponent {
  store = inject(HomeBudgetStore);

  regionEl = viewChild<ElementRef<HTMLElement>>('regionEl');

  focusRegion(): void {
    this.regionEl()?.nativeElement.focus();
  }
}
