import { Component } from '@angular/core';
import { SkeletonRegionComponent } from '../../../shared/components/skeleton-region/skeleton-region.component';
import { HomeBudgetTableSkeletonComponent } from '../table-skeleton/table-skeleton.component';

@Component({
  selector: 'fa-home-budget-skeleton',
  imports: [SkeletonRegionComponent, HomeBudgetTableSkeletonComponent],
  templateUrl: './skeleton.component.html',
  host: {
    class: 'mx-auto block max-w-6xl',
  },
})
export class HomeBudgetSkeletonComponent {}
