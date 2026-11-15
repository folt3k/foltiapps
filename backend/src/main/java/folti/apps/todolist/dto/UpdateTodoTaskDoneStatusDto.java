package folti.apps.todolist.dto;

import folti.apps.shared.ts.TsType;

@TsType
public record UpdateTodoTaskDoneStatusDto(boolean isDone) {}
