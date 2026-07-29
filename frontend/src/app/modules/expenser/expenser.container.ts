import { Component } from '@angular/core';
import { ExpenserBudgetComponent } from './budget/budget.component';
import { ExpenserListComponent } from './list/list.component';

@Component({
  selector: 'fa-expenser',
  imports: [ExpenserBudgetComponent, ExpenserListComponent],
  templateUrl: './expenser.container.html',
})
export class ExpenserContainer {}
