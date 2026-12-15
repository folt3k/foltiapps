import { Component, input, output } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideTaiga } from '@taiga-ui/core';
import { POLYMORPHEUS_CONTEXT } from '@taiga-ui/polymorpheus';
import { NoteDialogComponent, NoteDialogData } from './note-dialog.component';
import { NoteEditorComponent } from '../note-editor/note-editor.component';
import { NotesService } from '../notes.service';
import { NotesStore } from '../notes.store';
import { EMPTY_NOTE_CONTENT, NoteContent, UiNote } from '../notes.models';

@Component({
  selector: 'fa-note-editor',
  template: '',
})
class NoteEditorStubComponent {
  content = input.required<NoteContent>();
  contentChange = output<NoteContent>();
}

const CHANGED: NoteContent = {
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Changed' }] }],
};

const note = (overrides: Partial<UiNote> = {}): UiNote => {
  return {
    id: 1,
    title: 'Shopping',
    content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Milk' }] }] },
    pinned: false,
    position: null,
    createdAt: '2026-12-01T10:00:00Z',
    updatedAt: '2026-12-01T10:00:00Z',
    ...overrides,
  };
};

describe('NoteDialogComponent', () => {
  let fixture: ComponentFixture<NoteDialogComponent>;
  let component: NoteDialogComponent;
  let el: HTMLElement;
  let store: NotesStore;
  let service: {
    saveOnClose: ReturnType<typeof vi.fn>;
    togglePinned: ReturnType<typeof vi.fn>;
    removeNote: ReturnType<typeof vi.fn>;
  };
  let context: { data: NoteDialogData; completeWith: ReturnType<typeof vi.fn> };

  const button = (text: string): HTMLButtonElement | undefined =>
    Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.trim() === text);

  const editor = (): NoteEditorStubComponent =>
    fixture.debugElement.query(By.directive(NoteEditorStubComponent)).componentInstance;

  async function create(data: UiNote | null, storeNotes: UiNote[] = data ? [data] : []): Promise<void> {
    context = { data: { note: data }, completeWith: vi.fn() };
    await TestBed.configureTestingModule({
      imports: [NoteDialogComponent],
      providers: [
        provideTaiga(),
        { provide: NotesService, useValue: service },
        { provide: POLYMORPHEUS_CONTEXT, useValue: context },
      ],
    })
      .overrideComponent(NoteDialogComponent, {
        remove: { imports: [NoteEditorComponent] },
        add: { imports: [NoteEditorStubComponent] },
      })
      .compileComponents();
    store = TestBed.inject(NotesStore);
    store.setNotes({
      pinned: storeNotes.filter((e) => e.pinned),
      others: storeNotes.filter((e) => !e.pinned),
    });
    fixture = TestBed.createComponent(NoteDialogComponent);
    component = fixture.componentInstance;
    el = fixture.nativeElement;
    await fixture.whenStable();
  }

  beforeEach(() => {
    service = { saveOnClose: vi.fn(), togglePinned: vi.fn(), removeNote: vi.fn() };
  });

  describe('new note', () => {
    beforeEach(async () => {
      await create(null);
    });

    it('starts with an empty title and content', () => {
      expect(component.title.value).toBe('');
      expect(component.content()).toBe(EMPTY_NOTE_CONTENT);
      expect(editor().content()).toBe(EMPTY_NOTE_CONTENT);
      expect(el.querySelector('input')?.getAttribute('aria-label')).toBe('Tytuł');
      expect(el.querySelector('input')?.getAttribute('placeholder')).toBe('Tytuł...');
      expect(el.querySelector('input')?.getAttribute('maxlength')).toBe('255');
      expect(button('Usuń')).toBeUndefined();
    });

    it('capitalizes the first letter of the typed title', async () => {
      const input = el.querySelector('input')!;
      input.value = 'shopping';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await fixture.whenStable();
      expect(component.title.value).toBe('Shopping');
    });

    it('toggles the pin flag locally', async () => {
      button('Przypnij')!.click();
      await fixture.whenStable();
      expect(component.pinned()).toBe(true);
      expect(button('Odepnij')?.getAttribute('aria-pressed')).toBe('true');
      expect(service.togglePinned).not.toHaveBeenCalled();
    });

    it('saves the draft when destroyed', async () => {
      component.title.setValue('Title');
      editor().contentChange.emit(CHANGED);
      button('Przypnij')!.click();
      fixture.destroy();
      expect(service.saveOnClose).toHaveBeenCalledWith({
        note: null,
        title: 'Title',
        content: CHANGED,
        pinned: true,
      });
    });

    it('closes the dialog', () => {
      button('Zamknij')!.click();
      expect(context.completeWith).toHaveBeenCalled();
    });
  });

  describe('existing note', () => {
    it('fills the form with the note', async () => {
      const value = note();
      await create(value);
      expect(component.title.value).toBe('Shopping');
      expect(component.content()).toBe(value.content);
      expect(button('Usuń')).toBeDefined();
    });

    it('uses an empty title for notes without one', async () => {
      await create(note({ title: null }));
      expect(component.title.value).toBe('');
    });

    it('reads the pin state from the store and toggles it through the service', async () => {
      const value = note();
      await create(value);
      expect(component.pinned()).toBe(false);
      button('Przypnij')!.click();
      expect(service.togglePinned).toHaveBeenCalledWith(store.findNote(1));

      store.setPinned(1, true);
      await fixture.whenStable();
      expect(button('Odepnij')).toBeDefined();
    });

    it('does not toggle the pin of a note missing in the store', async () => {
      await create(note(), []);
      component.togglePinned();
      expect(service.togglePinned).not.toHaveBeenCalled();
      expect(component.pinned()).toBe(false);
    });

    it('removes the note without saving it on close', async () => {
      await create(note());
      button('Usuń')!.click();
      expect(service.removeNote).toHaveBeenCalledWith(store.findNote(1));
      expect(context.completeWith).toHaveBeenCalled();
      fixture.destroy();
      expect(service.saveOnClose).not.toHaveBeenCalled();
    });

    it('saves the edited note when destroyed', async () => {
      const value = note();
      await create(value);
      component.title.setValue('Renamed');
      fixture.destroy();
      expect(service.saveOnClose).toHaveBeenCalledWith({
        note: value,
        title: 'Renamed',
        content: value.content,
        pinned: false,
      });
    });
  });
});
