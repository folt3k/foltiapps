package folti.apps.notes;

import folti.apps.notes.dto.*;
import folti.apps.notes.entity.Note;
import folti.apps.notes.repository.NoteRepository;
import folti.shared.user.CurrentUserProvider;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.json.JsonMapper;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RequiredArgsConstructor
@Service
public class NotesService {
  private static final int MAX_CONTENT_BYTES = 100 * 1024;

  private final NoteRepository noteRepository;
  private final NotesMapper mapper;
  private final CurrentUserProvider currentUserProvider;
  private final JsonMapper jsonMapper;

  public NotesDto getNotes() {
    var familyId = currentUserProvider.currentFamilyId();
    return new NotesDto(
      pinnedNotes(familyId),
      noteRepository.findAllByFamilyIdAndPinnedFalseOrderByCreatedAtDesc(familyId)
    );
  }

  @Transactional
  public Note create(CreateNoteDto dto) {
    validateContent(dto.content());
    var familyId = currentUserProvider.currentFamilyId();
    var note = mapper.createFromDto(dto);
    note.setFamilyId(familyId);
    note.setAuthorId(currentUserProvider.currentUserId());
    if (!dto.pinned()) {
      return noteRepository.save(note);
    }
    var pinned = new ArrayList<>(pinnedNotes(familyId));
    note.setPosition(0);
    var saved = noteRepository.save(note);
    pinned.addFirst(saved);
    renumber(pinned);
    return saved;
  }

  @Transactional
  public Note update(Long id, UpsertNoteDto dto) {
    validateContent(dto.content());
    var note = findVisibleNote(id);
    mapper.updateFromDto(dto, note);
    return noteRepository.save(note);
  }

  @Transactional
  public void delete(Long id) {
    var note = findVisibleNote(id);
    noteRepository.delete(note);
    if (note.isPinned()) {
      renumber(pinnedNotes(note.getFamilyId()).stream().filter((e) -> !e.getId().equals(id)).toList());
    }
  }

  @Transactional
  public void updatePinned(Long id, UpdateNotePinnedDto dto) {
    var note = findVisibleNote(id);
    if (note.isPinned() == dto.isPinned()) {
      return;
    }
    var others = pinnedNotes(note.getFamilyId())
      .stream()
      .filter((e) -> !e.getId().equals(id))
      .toList();
    if (dto.isPinned()) {
      note.setPinned(true);
      var pinned = new ArrayList<Note>(others);
      pinned.addFirst(note);
      renumber(pinned);
    } else {
      note.setPinned(false);
      note.setPosition(null);
      noteRepository.save(note);
      renumber(others);
    }
  }

  @Transactional
  public void move(Long id, MoveNoteDto dto) {
    var note = findVisibleNote(id);
    if (!note.isPinned()) {
      throw new ResponseStatusException(HttpStatus.CONFLICT);
    }
    var pinned = new ArrayList<>(pinnedNotes(note.getFamilyId()));
    pinned.removeIf((e) -> e.getId().equals(id));
    pinned.add(Math.max(0, Math.min(dto.index(), pinned.size())), note);
    renumber(pinned);
  }

  private List<Note> pinnedNotes(Long familyId) {
    return noteRepository.findAllByFamilyIdAndPinnedTrueOrderByPositionAsc(familyId);
  }

  private Note findVisibleNote(Long id) {
    return noteRepository
      .findByIdAndFamilyId(id, currentUserProvider.currentFamilyId())
      .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
  }

  private void renumber(List<Note> notes) {
    for (var i = 0; i < notes.size(); i++) {
      notes.get(i).setPosition(i);
    }
    noteRepository.saveAll(notes);
  }

  private void validateContent(Map<String, Object> content) {
    if (!"doc".equals(content.get("type"))) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
    }
    var size = jsonMapper.writeValueAsString(content).getBytes(StandardCharsets.UTF_8).length;
    if (size > MAX_CONTENT_BYTES) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
    }
  }
}
