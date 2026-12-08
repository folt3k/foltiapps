package folti.apps.todolist;

import folti.apps.todolist.dto.*;
import folti.apps.todolist.entity.TodoSection;
import folti.apps.todolist.entity.TodoTask;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RequiredArgsConstructor
@RestController
@RequestMapping("/api/todo-list")
public class TodoListController {
  private final TodoListService todoListService;

  @GetMapping("/board")
  TodoBoardDto getBoard() {
    return this.todoListService.getBoard();
  }

  @PostMapping("/sections")
  TodoSection createSection(@Valid @RequestBody UpsertTodoSectionDto dto) {
    return this.todoListService.createSection(dto);
  }

  @PutMapping("/sections/{id}")
  TodoSection updateSection(@PathVariable Long id, @Valid @RequestBody UpsertTodoSectionDto dto) {
    return this.todoListService.updateSection(id, dto);
  }

  @DeleteMapping("/sections/{id}")
  void deleteSection(@PathVariable Long id) {
    this.todoListService.deleteSection(id);
  }

  @PatchMapping("/sections/{id}/move")
  void moveSection(@PathVariable Long id, @RequestBody MoveTodoSectionDto dto) {
    this.todoListService.moveSection(id, dto);
  }

  @PostMapping("/sections/{id}/tasks")
  TodoTask createTask(@PathVariable Long id, @Valid @RequestBody UpsertTodoTaskDto dto) {
    return this.todoListService.createTask(id, dto);
  }

  @PutMapping("/tasks/{id}")
  TodoTask updateTask(@PathVariable Long id, @Valid @RequestBody UpsertTodoTaskDto dto) {
    return this.todoListService.updateTask(id, dto);
  }

  @PatchMapping("/tasks/{id}/done")
  void updateTaskDoneStatus(@PathVariable Long id, @RequestBody UpdateTodoTaskDoneStatusDto dto) {
    this.todoListService.updateTaskDoneStatus(id, dto);
  }

  @PatchMapping("/tasks/{id}/move")
  void moveTask(@PathVariable Long id, @Valid @RequestBody MoveTodoTaskDto dto) {
    this.todoListService.moveTask(id, dto);
  }

  @DeleteMapping("/tasks/{id}")
  void deleteTask(@PathVariable Long id) {
    this.todoListService.deleteTask(id);
  }
}
