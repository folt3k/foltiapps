import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import {
  CdkDrag,
  CdkDragDrop,
  CdkDragPlaceholder,
  CdkDragStart,
  CdkDropList,
  DragStartDelay,
} from '@angular/cdk/drag-drop';
import { NoteCardComponent } from '../note-card/note-card.component';
import { UiNote } from '../notes.models';

export interface NoteMovedEvent {
  id: number;
  index: number;
}

const GAP_PX = 16;
const MIN_CARD_PX = 240;
const MAX_CARD_PX = 300;
const PHONE_MAX_PX = 640;

@Component({
  selector: 'fa-notes-grid',
  imports: [CdkDropList, CdkDrag, CdkDragPlaceholder, NoteCardComponent],
  templateUrl: './notes-grid.component.html',
  styleUrl: './notes-grid.component.css',
  host: {
    class: 'block',
  },
})
export class NotesGridComponent {
  notes = input.required<UiNote[]>();
  sortable = input(false);
  label = input.required<string>();

  moved = output<NoteMovedEvent>();

  readonly dragStartDelay: DragStartDelay = { touch: 250, mouse: 0 };

  private width = signal(0);
  placeholderHeight = signal<number | null>(null);

  count = computed(() => this.columnCount(this.width()));
  template = computed(() =>
    this.width() < PHONE_MAX_PX
      ? `repeat(${this.count()}, minmax(0, 1fr))`
      : `repeat(${this.count()}, minmax(0, ${MAX_CARD_PX}px))`,
  );

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      this.width.set(host.clientWidth);
      const observer = new ResizeObserver(([entry]) => this.width.set(entry.contentRect.width));
      observer.observe(host);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  dragStarted(event: CdkDragStart<UiNote>): void {
    this.placeholderHeight.set(event.source.element.nativeElement.offsetHeight);
  }

  drop(event: CdkDragDrop<UiNote[], UiNote[], UiNote>): void {
    if (event.previousIndex !== event.currentIndex) {
      this.moved.emit({ id: event.item.data.id, index: event.currentIndex });
    }
  }

  private columnCount(width: number): number {
    if (width < PHONE_MAX_PX) {
      return 1;
    }
    return Math.max(1, Math.floor((width + GAP_PX) / (MIN_CARD_PX + GAP_PX)));
  }
}
