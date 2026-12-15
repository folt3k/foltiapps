import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTaiga } from '@taiga-ui/core';
import { Editor } from '@tiptap/core';
import { NoteEditorComponent } from './note-editor.component';
import { NoteContent } from '../notes.models';

const CONTENT: NoteContent = {
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Milk' }] }],
};

describe('NoteEditorComponent', () => {
  let fixture: ComponentFixture<NoteEditorComponent>;
  let component: NoteEditorComponent;
  let el: HTMLElement;
  let emitted: NoteContent[];

  const editor = (): Editor => component['editor']!;

  const button = (label: string): HTMLButtonElement => {
    return Array.from(el.querySelectorAll<HTMLButtonElement>('[role="toolbar"] button')).find(
      (b) => b.textContent?.trim() === label,
    )!;
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NoteEditorComponent],
      providers: [provideTaiga()],
    }).compileComponents();
    fixture = TestBed.createComponent(NoteEditorComponent);
    component = fixture.componentInstance;
    el = fixture.nativeElement;
    fixture.componentRef.setInput('content', CONTENT);
    emitted = [];
    component.contentChange.subscribe((e) => emitted.push(e));
    await fixture.whenStable();
  });

  it('renders a labelled toolbar with exactly six formatting actions', () => {
    const toolbar = el.querySelector('[role="toolbar"]');
    expect(toolbar?.getAttribute('aria-label')).toBe('Formatowanie');
    expect(Array.from(toolbar!.querySelectorAll('button')).map((b) => b.textContent?.trim())).toEqual([
      'Pogrubienie',
      'Kursywa',
      'Przekreślenie',
      'Nagłówek',
      'Lista punktowana',
      'Lista numerowana',
    ]);
  });

  it('creates an accessible editor with the initial content', () => {
    const textbox = el.querySelector('.ProseMirror');
    expect(textbox?.getAttribute('role')).toBe('textbox');
    expect(textbox?.getAttribute('aria-multiline')).toBe('true');
    expect(textbox?.getAttribute('aria-label')).toBe('Treść notatki');
    expect(textbox?.classList.contains('note-rich')).toBe(true);
    expect(textbox?.textContent).toBe('Milk');
    expect(editor().getJSON()).toEqual(CONTENT);
  });

  it('emits json content on update', () => {
    editor().commands.insertContentAt(editor().state.doc.content.size - 1, ' and bread');
    expect(emitted.at(-1)).toEqual({
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Milk and bread' }] }],
    });
  });

  it('applies bold and marks the action as active', async () => {
    editor().commands.selectAll();
    button('Pogrubienie').click();
    await fixture.whenStable();
    expect(emitted.at(-1)?.content?.[0].content?.[0].marks).toEqual([{ type: 'bold' }]);
    expect(button('Pogrubienie').getAttribute('aria-pressed')).toBe('true');
    expect(button('Kursywa').getAttribute('aria-pressed')).toBe('false');
  });

  it('toggles an h3 heading', () => {
    editor().commands.selectAll();
    button('Nagłówek').click();
    expect(emitted.at(-1)?.content?.[0]).toMatchObject({ type: 'heading', attrs: { level: 3 } });
  });

  it('toggles bullet and ordered lists', () => {
    editor().commands.selectAll();
    button('Lista punktowana').click();
    expect(emitted.at(-1)?.content?.[0].type).toBe('bulletList');
    button('Lista numerowana').click();
    expect(emitted.at(-1)?.content?.[0].type).toBe('orderedList');
  });

  it('applies italic and strike marks', () => {
    editor().commands.selectAll();
    button('Kursywa').click();
    button('Przekreślenie').click();
    expect(emitted.at(-1)?.content?.[0].content?.[0].marks).toEqual([{ type: 'italic' }, { type: 'strike' }]);
  });

  it('does not support disabled extensions', () => {
    const names = editor().extensionManager.extensions.map((e) => e.name);
    expect(names).not.toContain('codeBlock');
    expect(names).not.toContain('blockquote');
    expect(names).not.toContain('underline');
    expect(editor().can().toggleHeading({ level: 1 })).toBe(false);
  });

  it('configures the link extension', () => {
    const link = editor().extensionManager.extensions.find((e) => e.name === 'link');
    expect(link?.options).toMatchObject({
      autolink: true,
      linkOnPaste: true,
      openOnClick: false,
      defaultProtocol: 'https',
    });
  });

  it('allows only safe link targets', () => {
    const link = editor().extensionManager.extensions.find((e) => e.name === 'link')!;
    const isAllowedUri = link.options.isAllowedUri as (url: string, ctx: unknown) => boolean;
    const ctx = { defaultValidate: () => true, protocols: [], defaultProtocol: 'https' };
    expect(isAllowedUri('https://example.com', ctx)).toBe(true);
    expect(isAllowedUri('example.com', ctx)).toBe(true);
    expect(isAllowedUri('mailto:user@example.com', ctx)).toBe(true);
    expect(isAllowedUri('javascript:alert(1)', ctx)).toBe(false);
    expect(isAllowedUri('ftp://example.com', ctx)).toBe(false);
    expect(isAllowedUri('https://example.com', { ...ctx, defaultValidate: () => false })).toBe(false);
  });

  it('rejects relative, protocol-relative and fragment link targets', () => {
    const link = editor().extensionManager.extensions.find((e) => e.name === 'link')!;
    const isAllowedUri = link.options.isAllowedUri as (url: string, ctx: unknown) => boolean;
    const ctx = { defaultValidate: () => true, protocols: [], defaultProtocol: 'https' };
    expect(isAllowedUri('/foo', ctx)).toBe(false);
    expect(isAllowedUri('//host', ctx)).toBe(false);
    expect(isAllowedUri('//example.com/path', ctx)).toBe(false);
    expect(isAllowedUri('./x', ctx)).toBe(false);
    expect(isAllowedUri('../x', ctx)).toBe(false);
    expect(isAllowedUri('#a', ctx)).toBe(false);
  });

  it('creates links for safe urls and refuses unsafe ones', () => {
    editor().commands.selectAll();
    editor().commands.setLink({ href: 'https://example.com' });
    expect(emitted.at(-1)?.content?.[0].content?.[0].marks).toEqual([
      expect.objectContaining({
        type: 'link',
        attrs: expect.objectContaining({ href: 'https://example.com' }),
      }),
    ]);
    expect(el.querySelector('.ProseMirror a')?.getAttribute('href')).toBe('https://example.com');

    editor().commands.selectAll();
    editor().commands.unsetLink();
    editor().commands.selectAll();
    expect(editor().commands.setLink({ href: 'javascript:alert(1)' })).toBe(false);
    expect(editor().getJSON().content?.[0].content?.[0].marks).toBeUndefined();
    expect(el.querySelector('.ProseMirror a')).toBeNull();
  });

  it('destroys the editor after the dialog close animation', () => {
    vi.useFakeTimers();
    try {
      const instance = editor();
      fixture.destroy();
      expect(instance.isDestroyed).toBe(false);
      vi.advanceTimersByTime(1000);
      expect(instance.isDestroyed).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});
