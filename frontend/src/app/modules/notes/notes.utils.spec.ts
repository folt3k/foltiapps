import { EMPTY_NOTE_CONTENT, NoteContent } from './notes.models';
import {
  isNoteEmpty,
  isSameNoteContent,
  matchesQuery,
  noteContentToText,
  noteLabel,
  normalizeSearchText,
  safeLinkHref,
} from './notes.utils';

const doc = (...texts: string[]): NoteContent => {
  return {
    type: 'doc',
    content: texts.map((text) => ({ type: 'paragraph', content: [{ type: 'text', text }] })),
  };
};

describe('notes utils', () => {
  describe('noteContentToText', () => {
    it('joins inline text without separators and blocks with spaces', () => {
      const content: NoteContent = {
        type: 'doc',
        content: [
          { type: 'heading', attrs: { level: 3 }, content: [{ type: 'text', text: 'Shopping' }] },
          {
            type: 'bulletList',
            content: [
              {
                type: 'listItem',
                content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Milk' }] }],
              },
              {
                type: 'listItem',
                content: [
                  {
                    type: 'paragraph',
                    content: [
                      { type: 'text', text: 'Br', marks: [{ type: 'bold' }] },
                      { type: 'text', text: 'ead' },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      };
      expect(noteContentToText(content)).toBe('Shopping Milk Bread');
    });

    it('keeps a word split by marks searchable as one word', () => {
      const content: NoteContent = {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              { type: 'text', text: 'Ko', marks: [{ type: 'bold' }] },
              { type: 'text', text: 't' },
            ],
          },
        ],
      };
      expect(noteContentToText(content)).toBe('Kot');
      expect(matchesQuery(normalizeSearchText(noteContentToText(content)), 'kot')).toBe(true);
    });

    it('separates text around hard breaks and between paragraphs', () => {
      const content: NoteContent = {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [{ type: 'text', text: 'One' }, { type: 'hardBreak' }, { type: 'text', text: 'Two' }],
          },
          { type: 'paragraph', content: [{ type: 'text', text: 'Three' }] },
        ],
      };
      expect(noteContentToText(content)).toBe('One Two Three');
    });

    it('returns an empty string for empty content', () => {
      expect(noteContentToText(EMPTY_NOTE_CONTENT)).toBe('');
      expect(noteContentToText({ type: 'doc' })).toBe('');
    });
  });

  describe('isNoteEmpty', () => {
    it('is empty without title and text', () => {
      expect(isNoteEmpty('', EMPTY_NOTE_CONTENT)).toBe(true);
      expect(isNoteEmpty('   ', doc('  ', '\n'))).toBe(true);
    });

    it('is not empty with a title or text', () => {
      expect(isNoteEmpty('Title', EMPTY_NOTE_CONTENT)).toBe(false);
      expect(isNoteEmpty('', doc('Text'))).toBe(false);
    });

    it('treats a structure without text as empty', () => {
      const content: NoteContent = {
        type: 'doc',
        content: [{ type: 'bulletList', content: [{ type: 'listItem', content: [{ type: 'paragraph' }] }] }],
      };
      expect(isNoteEmpty('', content)).toBe(true);
    });
  });

  describe('isSameNoteContent', () => {
    it('ignores the order of object keys', () => {
      const a: NoteContent = {
        type: 'doc',
        content: [{ type: 'heading', attrs: { level: 3 }, content: [{ type: 'text', text: 'A' }] }],
      };
      const b: NoteContent = {
        content: [{ content: [{ text: 'A', type: 'text' }], attrs: { level: 3 }, type: 'heading' }],
        type: 'doc',
      };
      expect(isSameNoteContent(a, b)).toBe(true);
      expect(isSameNoteContent(a, structuredClone(a))).toBe(true);
    });

    it('detects different values and missing keys', () => {
      expect(isSameNoteContent(doc('A'), doc('B'))).toBe(false);
      expect(isSameNoteContent({ type: 'doc' }, { type: 'doc', content: [] })).toBe(false);
      expect(isSameNoteContent({ type: 'doc', a: undefined }, { type: 'doc', b: undefined })).toBe(false);
    });

    it('respects the order of array items', () => {
      expect(isSameNoteContent(doc('A', 'B'), doc('A', 'B'))).toBe(true);
      expect(isSameNoteContent(doc('A', 'B'), doc('B', 'A'))).toBe(false);
      expect(isSameNoteContent(doc('A', 'B'), doc('A'))).toBe(false);
    });

    it('distinguishes arrays, objects, null and primitives', () => {
      expect(isSameNoteContent([], {})).toBe(false);
      expect(isSameNoteContent({ 0: 'a' }, ['a'])).toBe(false);
      expect(isSameNoteContent(null, {})).toBe(false);
      expect(isSameNoteContent(null, null)).toBe(true);
      expect(isSameNoteContent(1, '1')).toBe(false);
      expect(isSameNoteContent({ attrs: { start: 1 } }, { attrs: { start: '1' } })).toBe(false);
    });
  });

  describe('normalizeSearchText', () => {
    it('lowercases and removes polish diacritics', () => {
      expect(normalizeSearchText('Zażółć GĘŚLĄ Jaźń')).toBe('zazolc gesla jazn');
      expect(normalizeSearchText('ŁÓDŹ łąka')).toBe('lodz laka');
    });
  });

  describe('matchesQuery', () => {
    it('requires all words of the query', () => {
      expect(matchesQuery('buy milk and bread', 'milk bread')).toBe(true);
      expect(matchesQuery('buy milk and bread', 'milk  butter')).toBe(false);
    });

    it('matches word fragments', () => {
      expect(matchesQuery('shopping list', 'shop')).toBe(true);
    });

    it('matches everything for an empty query', () => {
      expect(matchesQuery('anything', '')).toBe(true);
    });
  });

  describe('noteLabel', () => {
    it('prefers the title', () => {
      expect(noteLabel({ title: 'Title', content: doc('Text') })).toBe('Title');
    });

    it('falls back to the first 60 characters of the text', () => {
      expect(noteLabel({ title: null, content: doc('  Text  ') })).toBe('Text');
      expect(noteLabel({ title: '', content: doc('a'.repeat(80)) })).toBe('a'.repeat(60));
    });

    it('falls back to a placeholder for an empty note', () => {
      expect(noteLabel({ title: null, content: EMPTY_NOTE_CONTENT })).toBe('bez tytułu');
    });
  });

  describe('safeLinkHref', () => {
    it('accepts http, https and mailto links', () => {
      expect(safeLinkHref('http://example.com')).toBe('http://example.com');
      expect(safeLinkHref('https://example.com/a?b=1#c')).toBe('https://example.com/a?b=1#c');
      expect(safeLinkHref('HTTPS://EXAMPLE.COM')).toBe('HTTPS://EXAMPLE.COM');
      expect(safeLinkHref('mailto:user@example.com')).toBe('mailto:user@example.com');
    });

    it('rejects dangerous and unsupported protocols', () => {
      expect(safeLinkHref('javascript:alert(1)')).toBeNull();
      expect(safeLinkHref(' JavaScript:alert(1)')).toBeNull();
      expect(safeLinkHref('data:text/html,<script>alert(1)</script>')).toBeNull();
      expect(safeLinkHref('vbscript:msgbox(1)')).toBeNull();
      expect(safeLinkHref('ftp://example.com')).toBeNull();
      expect(safeLinkHref('tel:123456789')).toBeNull();
    });

    it('adds the default protocol to urls without a scheme', () => {
      expect(safeLinkHref('example.com')).toBe('https://example.com');
      expect(safeLinkHref('www.example.com/a')).toBe('https://www.example.com/a');
      expect(safeLinkHref('example.com', 'http')).toBe('http://example.com');
    });

    it('rejects relative and malformed urls', () => {
      expect(safeLinkHref('/notes')).toBeNull();
      expect(safeLinkHref('//example.com')).toBeNull();
      expect(safeLinkHref('./notes')).toBeNull();
      expect(safeLinkHref('#top')).toBeNull();
      expect(safeLinkHref('')).toBeNull();
      expect(safeLinkHref('http://')).toBeNull();
    });

    it('rejects non string values', () => {
      expect(safeLinkHref(undefined)).toBeNull();
      expect(safeLinkHref(null)).toBeNull();
      expect(safeLinkHref(42)).toBeNull();
      expect(safeLinkHref({ href: 'https://example.com' })).toBeNull();
    });
  });
});
