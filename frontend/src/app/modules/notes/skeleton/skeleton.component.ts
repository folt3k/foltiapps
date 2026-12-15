import { Component } from '@angular/core';
import { SkeletonRegionComponent } from '../../../shared/components/skeleton-region/skeleton-region.component';

const CARDS = [
  { visibility: 'block', rows: ['w-3/4', 'w-1/2', 'w-2/3'] },
  { visibility: 'block', rows: ['w-2/3', 'w-2/5'] },
  { visibility: 'hidden md:block', rows: ['w-1/2', 'w-3/4', 'w-1/3', 'w-2/3'] },
  { visibility: 'hidden lg:block', rows: ['w-2/3', 'w-1/2'] },
];

@Component({
  selector: 'fa-notes-skeleton',
  imports: [SkeletonRegionComponent],
  templateUrl: './skeleton.component.html',
})
export class NotesSkeletonComponent {
  readonly cards = CARDS;
}
