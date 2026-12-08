import { Component, inject } from '@angular/core';
import { TuiIcon, TuiInput, TuiTextfield } from '@taiga-ui/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TuiInputNumber } from '@taiga-ui/kit';
import { DecimalPipe } from '@angular/common';
import { ExpenserStore } from '../expenser.store';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ExpenserService } from '../expenser.service';

@Component({
  selector: 'fa-expenser-budget',
  imports: [TuiIcon, TuiTextfield, TuiInput, FormsModule, TuiInputNumber, DecimalPipe, ReactiveFormsModule],
  templateUrl: './budget.component.html',
})
export class ExpenserBudgetComponent {
  public store = inject(ExpenserStore);
  private service = inject(ExpenserService);

  budgetInput = new FormControl<number | null>(this.store.budget());

  constructor() {
    this.budgetInput.valueChanges.pipe(takeUntilDestroyed()).subscribe((value) => {
      this.store.setBudget(value || 0);
    });
  }

  onInputBlur(): void {
    this.service.updateBudget(this.budgetInput.value || 0).subscribe();
  }
}
