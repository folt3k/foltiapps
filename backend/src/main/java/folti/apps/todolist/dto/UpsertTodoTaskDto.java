package folti.apps.todolist.dto;

import folti.shared.ts.TsType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@TsType
public record UpsertTodoTaskDto(
  @NotBlank @Size(max = 255) String name
) {
  public UpsertTodoTaskDto {
    name = name == null ? null : name.strip();
  }
}
