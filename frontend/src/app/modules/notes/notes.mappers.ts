import { Note } from '@api';
import { NoteContent, UiNote } from './notes.models';

export const toUiNote = (note: Note): UiNote => ({
  id: note.id,
  title: note.title ?? null,
  content: note.content as NoteContent,
  pinned: note.pinned,
  position: note.position ?? null,
  createdAt: String(note.createdAt),
  updatedAt: String(note.updatedAt),
});
