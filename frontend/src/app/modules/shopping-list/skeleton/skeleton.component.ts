import { Component } from '@angular/core';
import { SkeletonRegionComponent } from '../../../shared/components/skeleton-region/skeleton-region.component';

const ROW_WIDTHS = ['w-2/5', 'w-3/5', 'w-1/3', 'w-1/2', 'w-2/3', 'w-1/4'];

@Component({
  selector: 'fa-shopping-list-skeleton',
  imports: [SkeletonRegionComponent],
  templateUrl: './skeleton.component.html',
})
export class ShoppingListSkeletonComponent {
  readonly rows = ROW_WIDTHS;
}
