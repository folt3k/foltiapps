package folti.apps.notes;

import folti.apps.notes.dto.*;
import folti.apps.notes.entity.Note;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RequiredArgsConstructor
@RestController
@RequestMapping("/api/notes")
public class NotesController {
  private final NotesService notesService;

  @GetMapping
  NotesDto getNotes() {
    return this.notesService.getNotes();
  }

  @PostMapping
  Note createNote(@Valid @RequestBody CreateNoteDto dto) {
    return this.notesService.create(dto);
  }

  @PutMapping("/{id}")
  Note updateNote(@PathVariable Long id, @Valid @RequestBody UpsertNoteDto dto) {
    return this.notesService.update(id, dto);
  }

  @DeleteMapping("/{id}")
  void deleteNote(@PathVariable Long id) {
    this.notesService.delete(id);
  }

  @PatchMapping("/{id}/pinned")
  void updatePinned(@PathVariable Long id, @RequestBody UpdateNotePinnedDto dto) {
    this.notesService.updatePinned(id, dto);
  }

  @PatchMapping("/{id}/move")
  void moveNote(@PathVariable Long id, @RequestBody MoveNoteDto dto) {
    this.notesService.move(id, dto);
  }
}
