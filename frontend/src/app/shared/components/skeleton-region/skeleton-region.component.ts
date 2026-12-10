import { Component, input } from '@angular/core';

@Component({
  selector: 'fa-skeleton-region',
  templateUrl: './skeleton-region.component.html',
  host: {
    class: 'skeleton-appear block',
    role: 'status',
    'aria-live': 'polite',
  },
})
export class SkeletonRegionComponent {
  label = input.required<string>();
}
