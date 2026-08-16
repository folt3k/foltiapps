import { Component, effect, inject } from '@angular/core';
import { TuiInput, TuiTextfield } from '@taiga-ui/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TuiInputNumber } from '@taiga-ui/kit';
import { DecimalPipe } from '@angular/common';
import { ExpenserStore } from '../expenser.store';
import { toSignal } from '@angular/core/rxjs-interop';
import { ExpenserService } from '../expenser.service';

@Component({
  selector: 'fa-expenser-budget',
  imports: [TuiTextfield, TuiInput, FormsModule, TuiInputNumber, DecimalPipe, ReactiveFormsModule],
  templateUrl: './budget.component.html',
})
export class ExpenserBudgetComponent {
  budgetInput = new FormControl<number>(0);
  private budgeInputSignal = toSignal<number | null>(this.budgetInput.valueChanges);

  public store = inject(ExpenserStore);
  private service = inject(ExpenserService);

  constructor() {
    const ref = effect(
      () => {
        if (this.store.initialized()) {
          this.budgetInput.setValue(this.store.budget());
          ref.destroy();
        }
      },
      { manualCleanup: true },
    );

    effect(() => {
      this.store.setBudget(this.budgeInputSignal() || 0);
    });
  }

  onInputBlur(): void {
    this.service.updateBudget(this.budgetInput.value || 0).subscribe();
  }
}
