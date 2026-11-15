package folti.apps.todolist.dto;

import folti.apps.shared.ts.TsType;

@TsType
public record MoveTodoTaskDto(Long sectionId, int index) {}
