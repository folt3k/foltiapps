import { Component, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { SkeletonRegionComponent } from '../../../shared/components/skeleton-region/skeleton-region.component';

const COLUMNS = [
  { tile: 'bg-category-fixed-pale', visibility: 'block', rows: ['w-3/5', 'w-2/5', 'w-1/2', 'w-1/3'] },
  { tile: 'bg-category-entertainment-pale', visibility: 'block', rows: ['w-1/2', 'w-2/3', 'w-1/3', 'w-2/5'] },
  {
    tile: 'bg-category-culture-pale',
    visibility: 'hidden md:block',
    rows: ['w-2/5', 'w-1/2', 'w-3/5', 'w-1/4'],
  },
  {
    tile: 'bg-category-unexpected-pale',
    visibility: 'hidden md:block',
    rows: ['w-1/3', 'w-3/5', 'w-2/5', 'w-1/2'],
  },
];

@Component({
  selector: 'fa-home-budget-table-skeleton',
  imports: [NgTemplateOutlet, SkeletonRegionComponent],
  templateUrl: './table-skeleton.component.html',
})
export class HomeBudgetTableSkeletonComponent {
  withRegion = input(true);

  readonly columns = COLUMNS;
}
