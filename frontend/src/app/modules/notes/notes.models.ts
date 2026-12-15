import type { JSONContent } from '@tiptap/core';

export type NoteContent = JSONContent;

export interface UiNote {
  id: number;
  title: string | null;
  content: NoteContent;
  pinned: boolean;
  position: number | null;
  createdAt: string;
  updatedAt: string;
  loading?: boolean;
}

export interface NoteDraft {
  note: UiNote | null;
  title: string;
  content: NoteContent;
  pinned: boolean;
}

export const EMPTY_NOTE_CONTENT: NoteContent = { type: 'doc', content: [{ type: 'paragraph' }] };
