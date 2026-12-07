package folti.apps.todolist.dto;

import folti.shared.ts.TsType;
import jakarta.validation.constraints.NotNull;

@TsType
public record MoveTodoTaskDto(@NotNull Long sectionId, int index) {}
