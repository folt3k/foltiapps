package folti.apps.notes;

import folti.apps.notes.dto.CreateNoteDto;
import folti.apps.notes.dto.MoveNoteDto;
import folti.apps.notes.dto.NotesDto;
import folti.apps.notes.dto.UpdateNotePinnedDto;
import folti.apps.notes.dto.UpsertNoteDto;
import folti.apps.notes.entity.Note;
import folti.config.WebConfig;
import folti.shared.error.ApiExceptionHandler;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.junit.jupiter.web.SpringJUnitWebConfig;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringJUnitWebConfig(classes = {WebConfig.class, ApiExceptionHandler.class, NotesController.class})
class NotesControllerTest {
  private static final String DOC = "{\"type\":\"doc\",\"content\":[{\"type\":\"paragraph\"}]}";

  @MockitoBean
  private NotesService service;

  @Autowired
  private WebApplicationContext context;

  private MockMvc mockMvc;

  @BeforeEach
  void setUp() {
    mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
  }

  private static Note note() {
    var note = new Note();
    note.setId(5L);
    note.setTitle("Shopping");
    note.setContent(Map.of("type", "doc"));
    note.setPinned(true);
    note.setPosition(0);
    note.setCreatedAt(Instant.parse("2026-12-01T10:00:00Z"));
    note.setUpdatedAt(Instant.parse("2026-12-02T10:00:00Z"));
    note.setFamilyId(10L);
    note.setAuthorId(7L);
    return note;
  }

  @Test
  void getNotesSerializesNotesWithoutFamilyAndAuthor() throws Exception {
    when(service.getNotes()).thenReturn(new NotesDto(List.of(note()), List.of()));

    mockMvc
      .perform(get("/api/notes"))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.pinned[0].id").value(5))
      .andExpect(jsonPath("$.pinned[0].title").value("Shopping"))
      .andExpect(jsonPath("$.pinned[0].content.type").value("doc"))
      .andExpect(jsonPath("$.pinned[0].pinned").value(true))
      .andExpect(jsonPath("$.pinned[0].position").value(0))
      .andExpect(jsonPath("$.pinned[0].createdAt").exists())
      .andExpect(jsonPath("$.pinned[0].updatedAt").exists())
      .andExpect(jsonPath("$.pinned[0].familyId").doesNotExist())
      .andExpect(jsonPath("$.pinned[0].authorId").doesNotExist())
      .andExpect(jsonPath("$.others").isEmpty());
  }

  @Test
  void createNoteDelegatesValidRequest() throws Exception {
    when(service.create(any())).thenReturn(note());

    mockMvc
      .perform(
        post("/api/notes")
          .contentType(MediaType.APPLICATION_JSON)
          .content("{\"title\":\"  Shopping \",\"content\":" + DOC + ",\"pinned\":true}")
      )
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.id").value(5));
    verify(service).create(
      new CreateNoteDto("Shopping", Map.of("type", "doc", "content", List.of(Map.of("type", "paragraph"))), true)
    );
  }

  @Test
  void createNoteAcceptsMissingTitle() throws Exception {
    when(service.create(any())).thenReturn(note());

    mockMvc
      .perform(post("/api/notes").contentType(MediaType.APPLICATION_JSON).content("{\"content\":" + DOC + ",\"pinned\":false}"))
      .andExpect(status().isOk());
    verify(service).create(
      new CreateNoteDto(null, Map.of("type", "doc", "content", List.of(Map.of("type", "paragraph"))), false)
    );
  }

  @Test
  void createNoteRejectsMissingContent() throws Exception {
    mockMvc
      .perform(post("/api/notes").contentType(MediaType.APPLICATION_JSON).content("{\"title\":\"Title\"}"))
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.message").value("Nieprawidłowe dane żądania."));
    verifyNoInteractions(service);
  }

  @Test
  void updateNoteRejectsTooLongTitle() throws Exception {
    mockMvc
      .perform(
        put("/api/notes/3")
          .contentType(MediaType.APPLICATION_JSON)
          .content("{\"title\":\"" + "a".repeat(256) + "\",\"content\":" + DOC + "}")
      )
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.message").value("Nieprawidłowe dane żądania."));
    verifyNoInteractions(service);
  }

  @Test
  void updateNoteDelegatesValidRequest() throws Exception {
    when(service.update(eq(3L), any())).thenReturn(note());

    mockMvc
      .perform(put("/api/notes/3").contentType(MediaType.APPLICATION_JSON).content("{\"title\":\"\",\"content\":" + DOC + "}"))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.title").value("Shopping"));
    verify(service).update(
      3L,
      new UpsertNoteDto(null, Map.of("type", "doc", "content", List.of(Map.of("type", "paragraph"))))
    );
  }

  @Test
  void updateNoteReturnsNotFoundFromService() throws Exception {
    when(service.update(eq(3L), any())).thenThrow(new ResponseStatusException(HttpStatus.NOT_FOUND));

    mockMvc
      .perform(put("/api/notes/3").contentType(MediaType.APPLICATION_JSON).content("{\"content\":" + DOC + "}"))
      .andExpect(status().isNotFound());
  }

  @Test
  void deleteNoteDelegatesToService() throws Exception {
    mockMvc.perform(delete("/api/notes/4")).andExpect(status().isOk());
    verify(service).delete(4L);
  }

  @Test
  void updatePinnedReadsIsPinnedProperty() throws Exception {
    mockMvc
      .perform(patch("/api/notes/4/pinned").contentType(MediaType.APPLICATION_JSON).content("{\"isPinned\":true}"))
      .andExpect(status().isOk());
    verify(service).updatePinned(4L, new UpdateNotePinnedDto(true));
  }

  @Test
  void moveNoteDelegatesValidRequest() throws Exception {
    mockMvc
      .perform(patch("/api/notes/4/move").contentType(MediaType.APPLICATION_JSON).content("{\"index\":2}"))
      .andExpect(status().isOk());
    verify(service).move(4L, new MoveNoteDto(2));
  }

  @Test
  void moveNoteReturnsConflictForUnpinnedNote() throws Exception {
    doThrow(new ResponseStatusException(HttpStatus.CONFLICT)).when(service).move(4L, new MoveNoteDto(0));

    mockMvc
      .perform(patch("/api/notes/4/move").contentType(MediaType.APPLICATION_JSON).content("{\"index\":0}"))
      .andExpect(status().isConflict());
  }
}
