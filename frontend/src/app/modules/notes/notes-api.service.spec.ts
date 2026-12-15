import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { NotesApiService, UiNotes } from './notes-api.service';
import { UiNote } from './notes.models';

const CONTENT = { type: 'doc', content: [{ type: 'paragraph' }] };

const apiNote = (id: number, overrides: Record<string, unknown> = {}): Record<string, unknown> => {
  return {
    id,
    title: `Note ${id}`,
    content: CONTENT,
    pinned: false,
    createdAt: '2026-12-01T10:00:00Z',
    updatedAt: '2026-12-02T10:00:00Z',
    ...overrides,
  };
};

describe('NotesApiService', () => {
  let service: NotesApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(NotesApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('getNotes maps both sections to ui notes', () => {
    let result: UiNotes | undefined;
    service.getNotes().subscribe((e) => (result = e));
    const get = http.expectOne('/notes');
    expect(get.request.method).toBe('GET');
    get.flush({ pinned: [apiNote(1, { pinned: true, position: 0 })], others: [apiNote(2, { title: null })] });

    expect(result).toEqual({
      pinned: [
        {
          id: 1,
          title: 'Note 1',
          content: CONTENT,
          pinned: true,
          position: 0,
          createdAt: '2026-12-01T10:00:00Z',
          updatedAt: '2026-12-02T10:00:00Z',
        },
      ],
      others: [
        {
          id: 2,
          title: null,
          content: CONTENT,
          pinned: false,
          position: null,
          createdAt: '2026-12-01T10:00:00Z',
          updatedAt: '2026-12-02T10:00:00Z',
        },
      ],
    });
  });

  it('addNote posts the dto and maps the response', () => {
    const dto = { title: 'Title', content: CONTENT, pinned: true };
    let result: UiNote | undefined;
    service.addNote(dto).subscribe((e) => (result = e));
    const post = http.expectOne('/notes');
    expect(post.request.method).toBe('POST');
    expect(post.request.body).toEqual(dto);
    post.flush(apiNote(3, { pinned: true, position: 0 }));

    expect(result?.id).toBe(3);
    expect(result?.position).toBe(0);
  });

  it('editNote and removeNote use the note url', () => {
    const dto = { title: 'Title', content: CONTENT };
    let result: UiNote | undefined;
    service.editNote(3, dto).subscribe((e) => (result = e));
    const put = http.expectOne('/notes/3');
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual(dto);
    put.flush(apiNote(3, { title: undefined }));
    expect(result?.title).toBeNull();

    service.removeNote(3).subscribe();
    const del = http.expectOne('/notes/3');
    expect(del.request.method).toBe('DELETE');
    del.flush(null);
  });

  it('updatePinned and moveNote patch the note sub resources', () => {
    service.updatePinned(4, { isPinned: true }).subscribe();
    const pinned = http.expectOne('/notes/4/pinned');
    expect(pinned.request.method).toBe('PATCH');
    expect(pinned.request.body).toEqual({ isPinned: true });
    pinned.flush(null);

    service.moveNote(4, { index: 2 }).subscribe();
    const move = http.expectOne('/notes/4/move');
    expect(move.request.method).toBe('PATCH');
    expect(move.request.body).toEqual({ index: 2 });
    move.flush(null);
  });
});
