package folti.apps.todolist.dto;

import folti.shared.ts.TsType;
import folti.apps.todolist.entity.TodoSection;
import folti.apps.todolist.entity.TodoTask;

import java.util.List;

@TsType
public record TodoBoardDto(List<TodoSection> sections, List<TodoTask> tasks) {}
