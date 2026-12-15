package folti.apps.notes;

import folti.apps.notes.dto.CreateNoteDto;
import folti.apps.notes.dto.UpsertNoteDto;
import folti.apps.notes.entity.Note;
import org.mapstruct.Mapper;
import org.mapstruct.MappingTarget;
import org.mapstruct.ReportingPolicy;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE)
public interface NotesMapper {
  Note createFromDto(CreateNoteDto dto);

  void updateFromDto(UpsertNoteDto dto, @MappingTarget Note entity);
}
