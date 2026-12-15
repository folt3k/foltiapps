import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideTaiga } from '@taiga-ui/core';
import { NoteContentComponent } from '../note-content/note-content.component';
import { NoteCardComponent } from './note-card.component';
import { NotesService } from '../notes.service';
import { NotesDialogService } from '../notes-dialog.service';
import { UiNote } from '../notes.models';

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

describe('NoteCardComponent', () => {
  let fixture: ComponentFixture<NoteCardComponent>;
  let component: NoteCardComponent;
  let el: HTMLElement;
  let service: { togglePinned: ReturnType<typeof vi.fn>; removeNote: ReturnType<typeof vi.fn> };
  let dialog: { open: ReturnType<typeof vi.fn> };

  const button = (text: string): HTMLButtonElement | undefined =>
    Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.trim() === text);

  const openButton = (): HTMLButtonElement => el.querySelector('button.absolute')!;

  async function render(value: UiNote): Promise<void> {
    fixture.componentRef.setInput('note', value);
    await fixture.whenStable();
  }

  beforeEach(async () => {
    service = { togglePinned: vi.fn(), removeNote: vi.fn() };
    dialog = { open: vi.fn() };
    await TestBed.configureTestingModule({
      imports: [NoteCardComponent],
      providers: [
        provideTaiga(),
        { provide: NotesService, useValue: service },
        { provide: NotesDialogService, useValue: dialog },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(NoteCardComponent);
    component = fixture.componentInstance;
    el = fixture.nativeElement;
  });

  it('renders the title and content', async () => {
    await render(note());
    expect(el.querySelector('h3')?.textContent?.trim()).toBe('Shopping');
    expect(el.querySelector('fa-note-content')?.textContent).toContain('Milk');
  });

  it('hides the title heading for notes without a title', async () => {
    await render(note({ title: null }));
    expect(el.querySelector('h3')).toBeNull();
    expect(openButton().textContent?.trim()).toBe('Otwórz notatkę: Milk');
  });

  it('renders content headings one level below the card title', async () => {
    const content = {
      type: 'doc',
      content: [{ type: 'heading', attrs: { level: 3 }, content: [{ type: 'text', text: 'Header' }] }],
    };
    await render(note({ content }));
    expect(el.querySelector('article > h3')?.textContent?.trim()).toBe('Shopping');
    expect(el.querySelector('fa-note-content h4')?.textContent?.trim()).toBe('Header');
    expect(el.querySelector('fa-note-content h3')).toBeNull();

    await render(note({ title: null, content }));
    expect(el.querySelector('article > h3')).toBeNull();
    expect(el.querySelector('fa-note-content h3')?.textContent?.trim()).toBe('Header');
    expect(el.querySelector('fa-note-content h4')).toBeNull();
  });

  it('renders content links as non-interactive', async () => {
    await render(
      note({
        content: {
          type: 'doc',
          content: [
            {
              type: 'paragraph',
              content: [
                {
                  type: 'text',
                  text: 'site',
                  marks: [{ type: 'link', attrs: { href: 'https://example.com' } }],
                },
              ],
            },
          ],
        },
      }),
    );
    const content = fixture.debugElement.query(By.directive(NoteContentComponent));
    expect((content.componentInstance as NoteContentComponent).interactiveLinks()).toBe(false);
    expect(el.querySelector('fa-note-content a')?.getAttribute('tabindex')).toBe('-1');
  });

  it('opens the note dialog', async () => {
    const value = note();
    await render(value);
    expect(openButton().textContent?.trim()).toBe('Otwórz notatkę: Shopping');
    openButton().click();
    expect(dialog.open).toHaveBeenCalledWith(value);
  });

  it('pins and removes the note', async () => {
    const value = note();
    await render(value);
    button('Przypnij')!.click();
    expect(service.togglePinned).toHaveBeenCalledWith(value);
    button('Usuń')!.click();
    expect(service.removeNote).toHaveBeenCalledWith(value);
  });

  it('shows the unpin action for pinned notes', async () => {
    await render(note({ pinned: true, position: 0 }));
    expect(button('Odepnij')).toBeDefined();
    expect(button('Przypnij')).toBeUndefined();
  });

  it('renders only the pin and remove actions', async () => {
    await render(note({ pinned: true, position: 1 }));
    expect(Array.from(el.querySelectorAll('button')).map((b) => b.textContent?.trim())).toEqual([
      'Otwórz notatkę: Shopping',
      'Odepnij',
      'Usuń',
    ]);
  });

  it('renders the content above the open button without capturing pointer events', async () => {
    await render(note());
    const content = el.querySelector('fa-note-content')!;
    expect(content.classList).toContain('pointer-events-none');
    expect(content.classList).toContain('relative');
    expect(content.classList).toContain('z-1');
    expect(el.querySelector('h3')?.classList).toContain('mb-3');
    expect(el.querySelector('h3')?.classList).toContain('text-lg');
  });

  it('blocks actions while loading', async () => {
    await render(note({ loading: true }));
    expect(el.querySelector('article')?.getAttribute('aria-busy')).toBe('true');
    expect(Array.from(el.querySelectorAll('button')).every((b) => b.disabled)).toBe(true);
    component.open();
    expect(dialog.open).not.toHaveBeenCalled();
  });

  it('does not mark a loaded note as busy', async () => {
    await render(note());
    expect(el.querySelector('article')?.hasAttribute('aria-busy')).toBe(false);
  });
});
