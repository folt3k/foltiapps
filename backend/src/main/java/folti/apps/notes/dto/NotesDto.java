package folti.apps.notes.dto;

import folti.apps.notes.entity.Note;
import folti.shared.ts.TsType;

import java.util.List;

@TsType
public record NotesDto(List<Note> pinned, List<Note> others) {}
