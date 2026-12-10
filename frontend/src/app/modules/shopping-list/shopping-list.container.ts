import { Component, inject, OnInit, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { TuiLoader } from '@taiga-ui/core';
import { ShoppingListService } from './shopping-list.service';
import { ShoppingListStore } from './shopping-list.store';
import { PullToRefreshDirective } from './pull-to-refresh.directive';
import { ShoppingListToolbarComponent } from './toolbar/toolbar.component';
import { ShoppingListAddItemComponent } from './add-item/add-item.component';
import { ShoppingListListComponent } from './list/list.component';
import { ShoppingListSkeletonComponent } from './skeleton/skeleton.component';

@Component({
  selector: 'fa-shopping-list',
  imports: [
    TuiLoader,
    PullToRefreshDirective,
    ShoppingListToolbarComponent,
    ShoppingListAddItemComponent,
    ShoppingListListComponent,
    ShoppingListSkeletonComponent,
  ],
  templateUrl: './shopping-list.container.html',
})
export class ShoppingListContainer implements OnInit {
  private service = inject(ShoppingListService);
  public store = inject(ShoppingListStore);

  refreshing = signal(false);

  ngOnInit(): void {
    this.service.findItems().subscribe(() => {
      this.store.setInitialized();
    });
  }

  refresh(): void {
    this.refreshing.set(true);
    this.service
      .findItems()
      .pipe(finalize(() => this.refreshing.set(false)))
      .subscribe();
  }
}
