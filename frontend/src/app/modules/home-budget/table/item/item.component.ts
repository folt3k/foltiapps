import {
  afterNextRender,
  Component,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { TuiButton, TuiDataList, TuiDropdown } from '@taiga-ui/core';
import { HomeBudgetService } from '../../home-budget.service';
import { UiHomeBudgetItem } from '../../home-budget.store';
import { HomeBudgetEditItemComponent } from './edit-item/edit-item.component';

@Component({
  selector: 'fa-home-budget-item',
  imports: [DecimalPipe, TuiButton, TuiDropdown, TuiDataList, HomeBudgetEditItemComponent],
  templateUrl: './item.component.html',
})
export class HomeBudgetItemComponent {
  item = input.required<UiHomeBudgetItem>();
  detached = output<void>();

  editing = signal(false);
  isEditMenuOpen = signal(false);
  menuButtonEl = viewChild<ElementRef<HTMLButtonElement>>('menuButtonEl');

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

  remove(): void {
    this.service.removeItem(this.item().id).subscribe(() => {
      this.detached.emit();
    });
  }
}
