import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { TuiButton, TuiDataList, TuiDropdown, TuiIcon } from '@taiga-ui/core';
import { HomeBudgetCategory } from '@api';
import { HOME_BUDGET_CATEGORIES, HOME_BUDGET_CATEGORY_META } from '../../home-budget.models';
import { HomeBudgetService } from '../../home-budget.service';
import { UiHomeBudgetItem } from '../../home-budget.store';
import { HomeBudgetEditItemComponent } from './edit-item/edit-item.component';

@Component({
  selector: 'fa-home-budget-item',
  imports: [DecimalPipe, TuiButton, TuiDropdown, TuiDataList, TuiIcon, HomeBudgetEditItemComponent],
  templateUrl: './item.component.html',
})
export class HomeBudgetItemComponent {
  item = input.required<UiHomeBudgetItem>();
  detached = output<void>();

  editing = signal(false);
  isEditMenuOpen = signal(false);
  menuButtonEl = viewChild<ElementRef<HTMLButtonElement>>('menuButtonEl');

  moveTargets = computed(() =>
    HOME_BUDGET_CATEGORIES.filter((category) => category !== this.item().category).map((category) => ({
      category,
      ...HOME_BUDGET_CATEGORY_META[category],
    })),
  );

  private service = inject(HomeBudgetService);
  private injector = inject(Injector);

  startEdit(): void {
    this.editing.set(true);
  }

  stopEdit(): void {
    this.editing.set(false);
    afterNextRender(
      () => {
        this.menuButtonEl()?.nativeElement.focus();
      },
      { injector: this.injector },
    );
  }

  move(category: HomeBudgetCategory): void {
    this.service.moveItem(this.item(), category).subscribe(() => {
      this.detached.emit();
    });
  }

  remove(): void {
    this.service.removeItem(this.item().id).subscribe(() => {
      this.detached.emit();
    });
  }
}
