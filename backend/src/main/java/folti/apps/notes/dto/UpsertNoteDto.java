package folti.apps.notes.dto;

import folti.apps.notes.NotesUtils;
import folti.shared.ts.TsType;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.Map;

@TsType
public record UpsertNoteDto(
  @Size(max = 255) String title,
  @NotNull Map<String, Object> content
) {
  public UpsertNoteDto {
    title = NotesUtils.normalizeTitle(title);
  }
}
