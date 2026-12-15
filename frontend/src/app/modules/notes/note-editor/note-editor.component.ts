import {
  afterNextRender,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { Placeholder } from '@tiptap/extensions';
import { TuiButton } from '@taiga-ui/core';
import { NoteContent } from '../notes.models';
import { safeLinkHref } from '../notes.utils';

interface FormatAction {
  id: string;
  label: string;
  icon: string;
  isActive: (editor: Editor) => boolean;
  run: (editor: Editor) => void;
}

const EDITOR_DESTROY_DELAY_MS = 1000;

const FORMAT_ACTIONS: FormatAction[] = [
  {
    id: 'bold',
    label: 'Pogrubienie',
    icon: '@tui.bold',
    isActive: (e) => e.isActive('bold'),
    run: (e) => e.chain().focus().toggleBold().run(),
  },
  {
    id: 'italic',
    label: 'Kursywa',
    icon: '@tui.italic',
    isActive: (e) => e.isActive('italic'),
    run: (e) => e.chain().focus().toggleItalic().run(),
  },
  {
    id: 'strike',
    label: 'Przekreślenie',
    icon: '@tui.strikethrough',
    isActive: (e) => e.isActive('strike'),
    run: (e) => e.chain().focus().toggleStrike().run(),
  },
  {
    id: 'heading',
    label: 'Nagłówek',
    icon: '@tui.heading-3',
    isActive: (e) => e.isActive('heading', { level: 3 }),
    run: (e) => e.chain().focus().toggleHeading({ level: 3 }).run(),
  },
  {
    id: 'bulletList',
    label: 'Lista punktowana',
    icon: '@tui.list',
    isActive: (e) => e.isActive('bulletList'),
    run: (e) => e.chain().focus().toggleBulletList().run(),
  },
  {
    id: 'orderedList',
    label: 'Lista numerowana',
    icon: '@tui.list-ordered',
    isActive: (e) => e.isActive('orderedList'),
    run: (e) => e.chain().focus().toggleOrderedList().run(),
  },
];

@Component({
  selector: 'fa-note-editor',
  imports: [TuiButton],
  templateUrl: './note-editor.component.html',
  host: {
    class: 'flex flex-col',
  },
})
export class NoteEditorComponent {
  content = input.required<NoteContent>();
  contentChange = output<NoteContent>();

  readonly actions = FORMAT_ACTIONS;
  active = signal<Record<string, boolean>>({});

  private host = viewChild.required<ElementRef<HTMLElement>>('host');
  private editor: Editor | null = null;

  constructor() {
    afterNextRender(() => {
      this.editor = new Editor({
        element: this.host().nativeElement,
        content: this.content(),
        extensions: [
          StarterKit.configure({
            heading: { levels: [3] },
            code: false,
            codeBlock: false,
            blockquote: false,
            horizontalRule: false,
            link: {
              autolink: true,
              linkOnPaste: true,
              openOnClick: false,
              defaultProtocol: 'https',
              isAllowedUri: (url, ctx) =>
                ctx.defaultValidate(url) && !!safeLinkHref(url, ctx.defaultProtocol),
            },
            underline: false,
            dropcursor: false,
            trailingNode: false,
          }),
          Placeholder.configure({ placeholder: 'Treść notatki…' }),
        ],
        editorProps: {
          attributes: {
            class: 'note-rich note-editor',
            role: 'textbox',
            'aria-multiline': 'true',
            'aria-label': 'Treść notatki',
          },
        },
        onUpdate: ({ editor }) => this.contentChange.emit(editor.getJSON()),
        onTransaction: ({ editor }) => this.updateActive(editor),
      });
      this.updateActive(this.editor);
    });
    inject(DestroyRef).onDestroy(() => {
      const editor = this.editor;
      this.editor = null;
      setTimeout(() => editor?.destroy(), EDITOR_DESTROY_DELAY_MS);
    });
  }

  apply(action: FormatAction): void {
    if (this.editor) {
      action.run(this.editor);
    }
  }

  private updateActive(editor: Editor): void {
    this.active.set(Object.fromEntries(this.actions.map((e) => [e.id, e.isActive(editor)])));
  }
}
