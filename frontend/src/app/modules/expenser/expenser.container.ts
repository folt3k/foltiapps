import { Component, inject, OnInit } from '@angular/core';
import { ExpenserBudgetComponent } from './budget/budget.component';
import { ExpenserListComponent } from './list/list.component';
import { ExpenserSkeletonComponent } from './skeleton/skeleton.component';
import { ExpenserService } from './expenser.service';
import { forkJoin } from 'rxjs';
import { ExpenserStore } from './expenser.store';

@Component({
  selector: 'fa-expenser',
  imports: [ExpenserBudgetComponent, ExpenserListComponent, ExpenserSkeletonComponent],
  templateUrl: './expenser.container.html',
})
export class ExpenserContainer implements OnInit {
  private service = inject(ExpenserService);
  public store = inject(ExpenserStore);

  ngOnInit(): void {
    forkJoin([this.service.findBudget(), this.service.findItems()]).subscribe(() => {
      this.store.setInitialized();
    });
  }
}
