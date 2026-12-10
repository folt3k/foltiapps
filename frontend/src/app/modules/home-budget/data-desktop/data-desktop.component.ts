import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { TuiHint, TuiIcon } from '@taiga-ui/core';
import { HomeBudgetCategory } from '@api';
import { HomeBudgetStore } from '../home-budget.store';
import { HomeBudgetItemComponent } from './item/item.component';
import { HomeBudgetAddItemComponent } from './add-item/add-item.component';
import { HomeBudgetTotalComponent } from '../total/total.component';

@Component({
  selector: 'fa-home-budget-data-desktop',
  imports: [
    DecimalPipe,
    TuiIcon,
    TuiHint,
    HomeBudgetItemComponent,
    HomeBudgetAddItemComponent,
    HomeBudgetTotalComponent,
  ],
  templateUrl: './data-desktop.component.html',
})
export class HomeBudgetDataDesktopComponent {
  store = inject(HomeBudgetStore);

  hoveredColumn = signal<HomeBudgetCategory | null>(null);

  regionEl = viewChild<ElementRef<HTMLElement>>('regionEl');

  focusRegion(): void {
    this.regionEl()?.nativeElement.focus();
  }
}
