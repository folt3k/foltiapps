import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoteContentComponent } from './note-content.component';
import { NoteContent } from '../notes.models';

const linkDoc: NoteContent = {
  type: 'doc',
  content: [
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: 'site', marks: [{ type: 'link', attrs: { href: 'https://example.com' } }] },
      ],
    },
  ],
};

describe('NoteContentComponent', () => {
  let fixture: ComponentFixture<NoteContentComponent>;
  let el: HTMLElement;

  async function render(content: NoteContent): Promise<void> {
    fixture.componentRef.setInput('content', content);
    await fixture.whenStable();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NoteContentComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(NoteContentComponent);
    el = fixture.nativeElement;
  });

  it('renders paragraphs, headings as h4 and hard breaks', async () => {
    await render({
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 3 }, content: [{ type: 'text', text: 'Header' }] },
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'First' }, { type: 'hardBreak' }, { type: 'text', text: 'Second' }],
        },
        { type: 'paragraph' },
      ],
    });
    expect(el.querySelector('h4')?.textContent?.trim()).toBe('Header');
    expect(el.querySelector('h3')).toBeNull();
    const paragraphs = el.querySelectorAll('p');
    expect(paragraphs.length).toBe(2);
    expect(paragraphs[0].querySelector('br')).not.toBeNull();
    expect(paragraphs[0].textContent).toContain('First');
    expect(paragraphs[0].textContent).toContain('Second');
  });

  it('renders headings as h3 when the heading level is 3', async () => {
    fixture.componentRef.setInput('headingLevel', 3);
    await render({
      type: 'doc',
      content: [{ type: 'heading', attrs: { level: 3 }, content: [{ type: 'text', text: 'Header' }] }],
    });
    expect(el.querySelector('h3')?.textContent?.trim()).toBe('Header');
    expect(el.querySelector('h4')).toBeNull();
  });

  it('renders bullet and ordered lists with the start attribute', async () => {
    const item = (text: string) => ({
      type: 'listItem',
      content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
    });
    await render({
      type: 'doc',
      content: [
        { type: 'bulletList', content: [item('A'), item('B')] },
        { type: 'orderedList', attrs: { start: 3 }, content: [item('C')] },
        { type: 'orderedList', content: [item('D')] },
      ],
    });
    expect(el.querySelectorAll('ul > li').length).toBe(2);
    const lists = el.querySelectorAll('ol');
    expect(lists[0].getAttribute('start')).toBe('3');
    expect(lists[0].querySelector('li')?.textContent?.trim()).toBe('C');
    expect(lists[1].hasAttribute('start')).toBe(false);
  });

  it('renders nested marks', async () => {
    await render({
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'all', marks: [{ type: 'bold' }, { type: 'italic' }, { type: 'strike' }] },
            { type: 'text', text: 'plain' },
          ],
        },
      ],
    });
    const strike = el.querySelector('strong > em > s');
    expect(strike?.textContent?.trim()).toBe('all');
    expect(el.querySelector('p')?.textContent).toContain('plain');
  });

  it('ignores unknown nodes and marks and does not interpret html', async () => {
    await render({
      type: 'doc',
      content: [
        { type: 'codeBlock', content: [{ type: 'text', text: 'hidden' }] },
        {
          type: 'paragraph',
          content: [{ type: 'text', text: '<b>raw</b>', marks: [{ type: 'link' }, { type: 'bold' }] }],
        },
      ],
    });
    expect(el.textContent).not.toContain('hidden');
    expect(el.querySelector('pre, code')).toBeNull();
    expect(el.querySelector('a')).toBeNull();
    const strong = el.querySelector('p > strong');
    expect(strong?.textContent?.trim()).toBe('<b>raw</b>');
    expect(strong?.querySelector('b')).toBeNull();
  });

  it('renders safe links that open in a new tab', async () => {
    await render({
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Visit ' },
            {
              type: 'text',
              text: 'example',
              marks: [{ type: 'bold' }, { type: 'link', attrs: { href: 'https://example.com/path' } }],
            },
            { type: 'text', text: ' or ' },
            {
              type: 'text',
              text: 'mail',
              marks: [{ type: 'link', attrs: { href: 'mailto:user@example.com' } }],
            },
          ],
        },
      ],
    });
    const links = el.querySelectorAll('a');
    expect(links.length).toBe(2);
    expect(el.querySelector('p > strong > a')).toBe(links[0]);
    expect(links[0].getAttribute('href')).toBe('https://example.com/path');
    expect(links[0].getAttribute('target')).toBe('_blank');
    expect(links[0].getAttribute('rel')).toBe('noopener noreferrer nofollow');
    expect(links[0].textContent?.trim()).toBe('example');
    expect(links[1].getAttribute('href')).toBe('mailto:user@example.com');
    expect(links[1].textContent?.trim()).toBe('mail');
  });

  it('keeps links focusable by default', async () => {
    await render(linkDoc);
    const link = el.querySelector('a')!;
    expect(link.getAttribute('href')).toBe('https://example.com');
    expect(link.hasAttribute('tabindex')).toBe(false);
  });

  it('removes links from the tab order when links are not interactive', async () => {
    fixture.componentRef.setInput('interactiveLinks', false);
    await render(linkDoc);
    const link = el.querySelector('a')!;
    expect(link.getAttribute('href')).toBe('https://example.com');
    expect(link.getAttribute('tabindex')).toBe('-1');

    fixture.componentRef.setInput('interactiveLinks', true);
    await fixture.whenStable();
    expect(el.querySelector('a')!.hasAttribute('tabindex')).toBe(false);
  });

  it('renders unsafe or missing link targets as plain text', async () => {
    await render({
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'evil', marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }] },
            { type: 'text', text: ' data', marks: [{ type: 'link', attrs: { href: 'data:text/html,x' } }] },
            { type: 'text', text: ' relative', marks: [{ type: 'link', attrs: { href: '/notes' } }] },
            {
              type: 'text',
              text: ' italic',
              marks: [{ type: 'link', attrs: { href: 123 } }, { type: 'italic' }],
            },
          ],
        },
      ],
    });
    expect(el.querySelector('a')).toBeNull();
    expect(el.querySelector('p')?.textContent?.replace(/\s+/g, ' ')).toContain('evil data relative italic');
    expect(el.querySelector('p > em')?.textContent?.trim()).toBe('italic');
    expect(el.innerHTML).not.toContain('javascript:');
  });

  it('renders nothing for an empty document', async () => {
    await render({ type: 'doc' });
    expect(el.children.length).toBe(0);
  });
});
