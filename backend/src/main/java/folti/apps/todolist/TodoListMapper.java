package folti.apps.todolist;

import folti.apps.todolist.dto.UpdateTodoTaskDoneStatusDto;
import folti.apps.todolist.dto.UpsertTodoSectionDto;
import folti.apps.todolist.dto.UpsertTodoTaskDto;
import folti.apps.todolist.entity.TodoSection;
import folti.apps.todolist.entity.TodoTask;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.ReportingPolicy;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE)
public interface TodoListMapper {
  TodoSection createSectionFromDto(UpsertTodoSectionDto dto);

  void updateSectionFromDto(UpsertTodoSectionDto dto, @MappingTarget TodoSection entity);

  TodoTask createTaskFromDto(UpsertTodoTaskDto dto);

  void updateTaskFromDto(UpsertTodoTaskDto dto, @MappingTarget TodoTask entity);

  @Mapping(source = "isDone", target = "done")
  void updateTaskDoneStatus(UpdateTodoTaskDoneStatusDto dto, @MappingTarget TodoTask entity);
}
