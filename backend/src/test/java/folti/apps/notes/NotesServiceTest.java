package folti.apps.notes;

import folti.apps.notes.dto.CreateNoteDto;
import folti.apps.notes.dto.MoveNoteDto;
import folti.apps.notes.dto.UpdateNotePinnedDto;
import folti.apps.notes.dto.UpsertNoteDto;
import folti.apps.notes.entity.Note;
import folti.apps.notes.repository.NoteRepository;
import folti.shared.user.CurrentUserProvider;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.json.JsonMapper;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class NotesServiceTest {
  private static final Long FAMILY_ID = 10L;
  private static final Long USER_ID = 7L;
  private static final int MAX_CONTENT_BYTES = 100 * 1024;

  @Mock
  private NoteRepository noteRepository;

  @Mock
  private CurrentUserProvider currentUserProvider;

  private NotesService service;

  @BeforeEach
  void setUp() {
    service = new NotesService(noteRepository, new NotesMapperImpl(), currentUserProvider, JsonMapper.builder().build());
    lenient().when(currentUserProvider.currentFamilyId()).thenReturn(FAMILY_ID);
    lenient().when(currentUserProvider.currentUserId()).thenReturn(USER_ID);
  }

  private static Map<String, Object> doc(String text) {
    return new HashMap<>(Map.of(
      "type", "doc",
      "content", List.of(Map.of("type", "paragraph", "content", List.of(Map.of("type", "text", "text", text))))
    ));
  }

  private static Note note(Long id, Integer position) {
    var note = new Note();
    note.setId(id);
    note.setTitle("Note " + id);
    note.setContent(doc("Text " + id));
    note.setPinned(position != null);
    note.setPosition(position);
    note.setFamilyId(FAMILY_ID);
    note.setAuthorId(USER_ID);
    return note;
  }

  private static void assertStatus(Runnable action, HttpStatus status) {
    assertThatThrownBy(action::run)
      .isInstanceOfSatisfying(ResponseStatusException.class, e -> assertThat(e.getStatusCode()).isEqualTo(status));
  }

  private void givenVisible(Note note) {
    when(noteRepository.findByIdAndFamilyId(note.getId(), FAMILY_ID)).thenReturn(Optional.of(note));
  }

  private void givenPinned(Note... notes) {
    when(noteRepository.findAllByFamilyIdAndPinnedTrueOrderByPositionAsc(FAMILY_ID)).thenReturn(List.of(notes));
  }

  @Test
  void getNotesReturnsFamilyPinnedAndOtherNotes() {
    var pinned = List.of(note(1L, 0));
    var others = List.of(note(2L, null));
    when(noteRepository.findAllByFamilyIdAndPinnedTrueOrderByPositionAsc(FAMILY_ID)).thenReturn(pinned);
    when(noteRepository.findAllByFamilyIdAndPinnedFalseOrderByCreatedAtDesc(FAMILY_ID)).thenReturn(others);

    var result = service.getNotes();

    assertThat(result.pinned()).isSameAs(pinned);
    assertThat(result.others()).isSameAs(others);
  }

  @Test
  void createUnpinnedNoteAssignsFamilyAndAuthor() {
    when(noteRepository.save(any(Note.class))).thenAnswer(inv -> inv.getArgument(0));
    var content = doc("Milk");

    var result = service.create(new CreateNoteDto("  Shopping  ", content, false));

    assertThat(result.getTitle()).isEqualTo("Shopping");
    assertThat(result.getContent()).isEqualTo(content);
    assertThat(result.isPinned()).isFalse();
    assertThat(result.getPosition()).isNull();
    assertThat(result.getFamilyId()).isEqualTo(FAMILY_ID);
    assertThat(result.getAuthorId()).isEqualTo(USER_ID);
    verify(noteRepository, never()).saveAll(anyList());
    verify(noteRepository, never()).findAllByFamilyIdAndPinnedTrueOrderByPositionAsc(any());
  }

  @Test
  void createStoresBlankTitleAsNull() {
    when(noteRepository.save(any(Note.class))).thenAnswer(inv -> inv.getArgument(0));

    var result = service.create(new CreateNoteDto("   ", doc("Milk"), false));

    assertThat(result.getTitle()).isNull();
  }

  @Test
  void createPinnedNotePutsItFirstAndShiftsOthers() {
    var first = note(1L, 0);
    var second = note(2L, 1);
    givenPinned(first, second);
    when(noteRepository.save(any(Note.class))).thenAnswer(inv -> {
      Note saved = inv.getArgument(0);
      saved.setId(3L);
      return saved;
    });

    var result = service.create(new CreateNoteDto(null, doc("Milk"), true));

    assertThat(result.isPinned()).isTrue();
    assertThat(result.getPosition()).isZero();
    assertThat(first.getPosition()).isEqualTo(1);
    assertThat(second.getPosition()).isEqualTo(2);
    verify(noteRepository).saveAll(List.of(result, first, second));
  }

  @Test
  void createRejectsContentWithoutDocType() {
    assertStatus(
      () -> service.create(new CreateNoteDto("Title", Map.of("type", "paragraph"), false)),
      HttpStatus.BAD_REQUEST
    );
    verify(noteRepository, never()).save(any());
  }

  @Test
  void createRejectsContentLargerThanLimit() {
    var content = doc("a".repeat(MAX_CONTENT_BYTES));

    assertStatus(() -> service.create(new CreateNoteDto("Title", content, false)), HttpStatus.BAD_REQUEST);
    verify(noteRepository, never()).save(any());
  }

  @Test
  void createCountsContentSizeInUtf8Bytes() {
    var content = doc("ą".repeat(MAX_CONTENT_BYTES / 2));

    assertStatus(() -> service.create(new CreateNoteDto("Title", content, false)), HttpStatus.BAD_REQUEST);
  }

  @Test
  void createAcceptsContentBelowLimit() {
    when(noteRepository.save(any(Note.class))).thenAnswer(inv -> inv.getArgument(0));
    var content = doc("a".repeat(MAX_CONTENT_BYTES - 200));

    var result = service.create(new CreateNoteDto(null, content, false));

    assertThat(result.getContent()).isEqualTo(content);
  }

  @Test
  void updateChangesTitleAndContentKeepingPinState() {
    var existing = note(1L, 2);
    givenVisible(existing);
    when(noteRepository.save(any(Note.class))).thenAnswer(inv -> inv.getArgument(0));
    var content = doc("Changed");

    var result = service.update(1L, new UpsertNoteDto("  New  ", content));

    assertThat(result).isSameAs(existing);
    assertThat(result.getTitle()).isEqualTo("New");
    assertThat(result.getContent()).isEqualTo(content);
    assertThat(result.isPinned()).isTrue();
    assertThat(result.getPosition()).isEqualTo(2);
    assertThat(result.getFamilyId()).isEqualTo(FAMILY_ID);
    assertThat(result.getAuthorId()).isEqualTo(USER_ID);
  }

  @Test
  void updateClearsTitle() {
    var existing = note(1L, null);
    givenVisible(existing);
    when(noteRepository.save(any(Note.class))).thenAnswer(inv -> inv.getArgument(0));

    var result = service.update(1L, new UpsertNoteDto("", doc("Text")));

    assertThat(result.getTitle()).isNull();
  }

  @Test
  void updateReturnsNotFoundForForeignNote() {
    when(noteRepository.findByIdAndFamilyId(1L, FAMILY_ID)).thenReturn(Optional.empty());

    assertStatus(() -> service.update(1L, new UpsertNoteDto("Title", doc("Text"))), HttpStatus.NOT_FOUND);
    verify(noteRepository, never()).save(any());
  }

  @Test
  void updateRejectsInvalidContent() {
    assertStatus(() -> service.update(1L, new UpsertNoteDto("Title", Map.of())), HttpStatus.BAD_REQUEST);
    verify(noteRepository, never()).save(any());
  }

  @Test
  void deleteUnpinnedNoteDoesNotRenumber() {
    var existing = note(1L, null);
    givenVisible(existing);

    service.delete(1L);

    verify(noteRepository).delete(existing);
    verify(noteRepository, never()).saveAll(anyList());
  }

  @Test
  void deletePinnedNoteRenumbersRemainingPinned() {
    var first = note(1L, 0);
    var second = note(2L, 1);
    var third = note(3L, 2);
    givenVisible(first);
    givenPinned(first, second, third);

    service.delete(1L);

    verify(noteRepository).delete(first);
    assertThat(second.getPosition()).isZero();
    assertThat(third.getPosition()).isEqualTo(1);
    verify(noteRepository).saveAll(List.of(second, third));
  }

  @Test
  void deleteReturnsNotFoundForForeignNote() {
    when(noteRepository.findByIdAndFamilyId(1L, FAMILY_ID)).thenReturn(Optional.empty());

    assertStatus(() -> service.delete(1L), HttpStatus.NOT_FOUND);
    verify(noteRepository, never()).delete(any());
  }

  @Test
  void updatePinnedDoesNothingWhenStateIsUnchanged() {
    var existing = note(1L, 0);
    givenVisible(existing);

    service.updatePinned(1L, new UpdateNotePinnedDto(true));

    assertThat(existing.getPosition()).isZero();
    verify(noteRepository, never()).save(any());
    verify(noteRepository, never()).saveAll(anyList());
  }

  @Test
  void pinningPutsNoteFirst() {
    var existing = note(3L, null);
    var first = note(1L, 0);
    var second = note(2L, 1);
    givenVisible(existing);
    givenPinned(first, second);

    service.updatePinned(3L, new UpdateNotePinnedDto(true));

    assertThat(existing.isPinned()).isTrue();
    assertThat(existing.getPosition()).isZero();
    assertThat(first.getPosition()).isEqualTo(1);
    assertThat(second.getPosition()).isEqualTo(2);
    verify(noteRepository).saveAll(List.of(existing, first, second));
  }

  @Test
  void unpinningClearsPositionAndRenumbersRemaining() {
    var first = note(1L, 0);
    var second = note(2L, 1);
    var third = note(3L, 2);
    givenVisible(second);
    givenPinned(first, second, third);

    service.updatePinned(2L, new UpdateNotePinnedDto(false));

    assertThat(second.isPinned()).isFalse();
    assertThat(second.getPosition()).isNull();
    verify(noteRepository).save(second);
    assertThat(first.getPosition()).isZero();
    assertThat(third.getPosition()).isEqualTo(1);
    verify(noteRepository).saveAll(List.of(first, third));
  }

  @Test
  void updatePinnedReturnsNotFoundForForeignNote() {
    when(noteRepository.findByIdAndFamilyId(1L, FAMILY_ID)).thenReturn(Optional.empty());

    assertStatus(() -> service.updatePinned(1L, new UpdateNotePinnedDto(true)), HttpStatus.NOT_FOUND);
  }

  @Test
  void moveReordersPinnedNotes() {
    var first = note(1L, 0);
    var second = note(2L, 1);
    var third = note(3L, 2);
    givenVisible(third);
    givenPinned(first, second, third);

    service.move(3L, new MoveNoteDto(0));

    assertThat(third.getPosition()).isZero();
    assertThat(first.getPosition()).isEqualTo(1);
    assertThat(second.getPosition()).isEqualTo(2);
    verify(noteRepository).saveAll(List.of(third, first, second));
  }

  @Test
  void moveClampsIndexToUpperBound() {
    var first = note(1L, 0);
    var second = note(2L, 1);
    givenVisible(first);
    givenPinned(first, second);

    service.move(1L, new MoveNoteDto(10));

    assertThat(second.getPosition()).isZero();
    assertThat(first.getPosition()).isEqualTo(1);
  }

  @Test
  void moveClampsNegativeIndexToZero() {
    var first = note(1L, 0);
    var second = note(2L, 1);
    givenVisible(second);
    givenPinned(first, second);

    service.move(2L, new MoveNoteDto(-5));

    assertThat(second.getPosition()).isZero();
    assertThat(first.getPosition()).isEqualTo(1);
  }

  @Test
  void moveRejectsUnpinnedNote() {
    givenVisible(note(1L, null));

    assertStatus(() -> service.move(1L, new MoveNoteDto(0)), HttpStatus.CONFLICT);
    verify(noteRepository, never()).saveAll(anyList());
  }

  @Test
  void moveReturnsNotFoundForForeignNote() {
    when(noteRepository.findByIdAndFamilyId(1L, FAMILY_ID)).thenReturn(Optional.empty());

    assertStatus(() -> service.move(1L, new MoveNoteDto(0)), HttpStatus.NOT_FOUND);
    verify(noteRepository, never()).saveAll(anyList());
  }
}
