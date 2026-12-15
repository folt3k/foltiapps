import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { CreateNoteDto, MoveNoteDto, Note, NotesDto, UpdateNotePinnedDto, UpsertNoteDto } from '@api';
import { UiNote } from './notes.models';
import { toUiNote } from './notes.mappers';

export interface UiNotes {
  pinned: UiNote[];
  others: UiNote[];
}

@Service()
export class NotesApiService {
  private http = inject(HttpClient);

  getNotes(): Observable<UiNotes> {
    return this.http
      .get<NotesDto>(`/notes`)
      .pipe(map((dto) => ({ pinned: dto.pinned.map(toUiNote), others: dto.others.map(toUiNote) })));
  }

  addNote(dto: CreateNoteDto): Observable<UiNote> {
    return this.http.post<Note>(`/notes`, dto).pipe(map(toUiNote));
  }

  editNote(noteId: number, dto: UpsertNoteDto): Observable<UiNote> {
    return this.http.put<Note>(`/notes/${noteId}`, dto).pipe(map(toUiNote));
  }

  removeNote(noteId: number): Observable<void> {
    return this.http.delete<void>(`/notes/${noteId}`);
  }

  updatePinned(noteId: number, dto: UpdateNotePinnedDto): Observable<void> {
    return this.http.patch<void>(`/notes/${noteId}/pinned`, dto);
  }

  moveNote(noteId: number, dto: MoveNoteDto): Observable<void> {
    return this.http.patch<void>(`/notes/${noteId}/move`, dto);
  }
}
