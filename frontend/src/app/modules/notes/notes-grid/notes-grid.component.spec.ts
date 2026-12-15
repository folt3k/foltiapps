import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CdkDragDrop, CdkDragStart } from '@angular/cdk/drag-drop';
import { provideTaiga } from '@taiga-ui/core';
import { NoteMovedEvent, NotesGridComponent } from './notes-grid.component';
import { NotesService } from '../notes.service';
import { NotesDialogService } from '../notes-dialog.service';
import { UiNote } from '../notes.models';

const note = (id: number): UiNote => {
  return {
    id,
    title: `Note ${id}`,
    content: { type: 'doc' },
    pinned: true,
    position: id - 1,
    createdAt: '2026-12-01T10:00:00Z',
    updatedAt: '2026-12-01T10:00:00Z',
  };
};

const NOTES = [1, 2, 3, 4, 5, 6, 7].map(note);

describe('NotesGridComponent', () => {
  let fixture: ComponentFixture<NotesGridComponent>;
  let component: NotesGridComponent;
  let el: HTMLElement;
  let resize: ((entries: { contentRect: { width: number } }[]) => void) | undefined;
  let disconnect: ReturnType<typeof vi.fn>;
  let moved: NoteMovedEvent[];

  async function setWidth(width: number): Promise<void> {
    resize?.([{ contentRect: { width } }]);
    await fixture.whenStable();
  }

  const dropEvent = (
    item: UiNote,
    previousIndex: number,
    currentIndex: number,
  ): CdkDragDrop<UiNote[], UiNote[], UiNote> => {
    return { item: { data: item }, previousIndex, currentIndex } as unknown as CdkDragDrop<
      UiNote[],
      UiNote[],
      UiNote
    >;
  };

  beforeEach(async () => {
    resize = undefined;
    disconnect = vi.fn();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: (entries: { contentRect: { width: number } }[]) => void) {
          resize = callback;
        }
        observe = vi.fn();
        disconnect = disconnect;
      },
    );
    await TestBed.configureTestingModule({
      imports: [NotesGridComponent],
      providers: [
        provideTaiga(),
        { provide: NotesService, useValue: { togglePinned: vi.fn(), removeNote: vi.fn() } },
        { provide: NotesDialogService, useValue: { open: vi.fn() } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(NotesGridComponent);
    component = fixture.componentInstance;
    el = fixture.nativeElement;
    fixture.componentRef.setInput('notes', NOTES);
    fixture.componentRef.setInput('label', 'Pinned notes');
    moved = [];
    component.moved.subscribe((e) => moved.push(e));
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders a labelled list of notes', () => {
    const list = el.querySelector('[role="list"]');
    expect(list?.getAttribute('aria-label')).toBe('Pinned notes');
    expect(el.querySelectorAll('[role="listitem"]').length).toBe(7);
    expect(resize).toBeDefined();
  });

  it('renders notes in a single drop list in their global order', async () => {
    await setWidth(1000);
    expect(el.querySelectorAll('.cdk-drop-list').length).toBe(1);
    const items = Array.from(el.querySelectorAll('[role="listitem"]'));
    expect(items.map((e) => Number(e.getAttribute('aria-posinset')))).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(items.map((e) => e.querySelector('h3')?.textContent?.trim())).toEqual(NOTES.map((e) => e.title));
    expect(items.every((e) => e.getAttribute('aria-setsize') === '7')).toBe(true);
  });

  it('uses one flexible column on phones', async () => {
    await setWidth(300);
    expect(component.count()).toBe(1);
    expect(component.template()).toBe('repeat(1, minmax(0, 1fr))');
    await setWidth(639);
    expect(component.count()).toBe(1);
    expect(component.template()).toBe('repeat(1, minmax(0, 1fr))');
  });

  it('fits columns of limited width from the phone breakpoint up', async () => {
    await setWidth(640);
    expect(component.count()).toBe(2);
    expect(component.template()).toBe('repeat(2, minmax(0, 300px))');
    await setWidth(1000);
    expect(component.count()).toBe(3);
    expect(component.template()).toBe('repeat(3, minmax(0, 300px))');
    const list = el.querySelector<HTMLElement>('[role="list"]');
    expect(list?.style.gridTemplateColumns).toBe('repeat(3, minmax(0, 300px))');
  });

  it('emits the new index after a drop', () => {
    component.drop(dropEvent(NOTES[0], 0, 5));
    expect(moved).toEqual([{ id: 1, index: 5 }]);
  });

  it('sizes the placeholder to the height of the dragged card', () => {
    expect(component.placeholderHeight()).toBeNull();
    const element = document.createElement('div');
    Object.defineProperty(element, 'offsetHeight', { value: 184 });
    component.dragStarted({
      source: { element: { nativeElement: element } },
    } as unknown as CdkDragStart<UiNote>);
    expect(component.placeholderHeight()).toBe(184);
  });

  it('ignores drops at the same place', () => {
    component.drop(dropEvent(NOTES[4], 4, 4));
    expect(moved).toEqual([]);
  });

  it('enables dragging only when sortable and the note is not loading', async () => {
    const drags = () => Array.from(el.querySelectorAll('[role="listitem"]'));
    expect(drags().every((e) => e.classList.contains('cdk-drag-disabled'))).toBe(true);
    expect(el.querySelector('.cdk-drop-list')?.classList.contains('cdk-drop-list-disabled')).toBe(true);

    fixture.componentRef.setInput('notes', [{ ...NOTES[0], loading: true }, ...NOTES.slice(1)]);
    fixture.componentRef.setInput('sortable', true);
    await fixture.whenStable();
    expect(el.querySelector('.cdk-drop-list')?.classList.contains('cdk-drop-list-disabled')).toBe(false);
    expect(drags()[0].classList.contains('cdk-drag-disabled')).toBe(true);
    expect(drags()[1].classList.contains('cdk-drag-disabled')).toBe(false);
    expect(drags()[1].classList.contains('cursor-grab')).toBe(true);
    expect(el.querySelectorAll('button').length).toBe(21);
    expect(Array.from(el.querySelectorAll('button')).some((b) => b.textContent?.includes('Przesuń'))).toBe(
      false,
    );
  });

  it('disconnects the resize observer on destroy', () => {
    fixture.destroy();
    expect(disconnect).toHaveBeenCalled();
  });
});
