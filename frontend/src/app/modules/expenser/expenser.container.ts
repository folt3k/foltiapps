import { Component, inject, OnInit } from '@angular/core';
import { ExpenserBudgetComponent } from './budget/budget.component';
import { ExpenserListComponent } from './list/list.component';
import { ExpenserService } from './expenser.service';

@Component({
  selector: 'fa-expenser',
  imports: [ExpenserBudgetComponent, ExpenserListComponent],
  templateUrl: './expenser.container.html',
})
export class ExpenserContainer implements OnInit {
  private service = inject(ExpenserService);

  ngOnInit(): void {
    this.service.findItems().subscribe();
  }
}
