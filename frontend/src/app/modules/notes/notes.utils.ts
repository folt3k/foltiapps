import { NoteContent, UiNote } from './notes.models';

const BLOCK_NODE_TYPES = new Set(['paragraph', 'heading', 'listItem']);

export const noteContentToText = (content: NoteContent): string => {
  let text = '';
  const visit = (node: NoteContent): void => {
    if (node.type === 'hardBreak' || BLOCK_NODE_TYPES.has(node.type ?? '')) {
      text += ' ';
    }
    text += node.text ?? '';
    node.content?.forEach(visit);
  };
  visit(content);
  return text.replace(/\s+/g, ' ').trim();
};

export const isSameNoteContent = (a: unknown, b: unknown): boolean => {
  if (a === b) {
    return true;
  }
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) {
    return false;
  }
  if (Array.isArray(a) !== Array.isArray(b)) {
    return false;
  }
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  const keys = Object.keys(left);
  return (
    keys.length === Object.keys(right).length &&
    keys.every((key) => Object.hasOwn(right, key) && isSameNoteContent(left[key], right[key]))
  );
};

export const isNoteEmpty = (title: string, content: NoteContent): boolean =>
  !title.trim() && !noteContentToText(content).trim();

export const normalizeSearchText = (value: string): string => {
  return value
    .toLocaleLowerCase('pl')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ł/g, 'l');
};

export const matchesQuery = (text: string, normalizedQuery: string): boolean => {
  return normalizedQuery
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => text.includes(word));
};

export const noteLabel = (note: Pick<UiNote, 'title' | 'content'>): string =>
  note.title || noteContentToText(note.content).trim().slice(0, 60) || 'bez tytułu';

const SAFE_LINK_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);

export const normalizeLinkHref = (href: string, defaultProtocol = 'https'): string | null => {
  const value = href.trim();
  if (!value || /^[/.#]/.test(value)) {
    return null;
  }
  return /^[a-z][a-z\d+.-]*:/i.test(value) ? value : `${defaultProtocol}://${value}`;
};

export const safeLinkHref = (href: unknown, defaultProtocol = 'https'): string | null => {
  const normalized = typeof href === 'string' ? normalizeLinkHref(href, defaultProtocol) : null;
  if (!normalized) {
    return null;
  }
  try {
    return SAFE_LINK_PROTOCOLS.has(new URL(normalized).protocol) ? normalized : null;
  } catch {
    return null;
  }
};
