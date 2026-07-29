import { Component, computed, input, signal } from '@angular/core';
import { TuiInput, TuiTextfield } from '@taiga-ui/core';
import { FormsModule } from '@angular/forms';
import { TuiInputNumber } from '@taiga-ui/kit';
import { DecimalPipe } from '@angular/common';

@Component({
  selector: 'fa-expenser-budget',
  imports: [TuiTextfield, TuiInput, FormsModule, TuiInputNumber, DecimalPipe],
  templateUrl: './budget.component.html',
})
export class ExpenserBudgetComponent {
  spent = input<number>(2000);
  budget = signal<number>(0);

  remaining = computed(() => {
    return this.budget() - this.spent();
  });
}
