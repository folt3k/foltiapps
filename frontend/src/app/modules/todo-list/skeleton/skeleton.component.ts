import { Component } from '@angular/core';
import { SkeletonRegionComponent } from '../../../shared/components/skeleton-region/skeleton-region.component';

const SECTIONS = [
  { tone: 'bg-pastel-amber', visibility: 'flex', rows: ['w-3/4', 'w-1/2', 'w-2/3'] },
  { tone: 'bg-pastel-mint', visibility: 'hidden lg:flex', rows: ['w-2/3', 'w-2/5'] },
  { tone: 'bg-pastel-sky', visibility: 'hidden 2xl:flex', rows: ['w-1/2', 'w-3/4', 'w-1/3'] },
];

@Component({
  selector: 'fa-todo-list-skeleton',
  imports: [SkeletonRegionComponent],
  templateUrl: './skeleton.component.html',
})
export class TodoListSkeletonComponent {
  readonly sections = SECTIONS;
}
