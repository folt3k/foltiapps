package folti.apps.todolist.dto;

import folti.shared.ts.TsType;

@TsType
public record UpdateTodoTaskDoneStatusDto(boolean isDone) {}
