package folti.apps.todolist;

import folti.apps.todolist.dto.*;
import folti.apps.todolist.entity.TodoSection;
import folti.apps.todolist.entity.TodoTask;
import folti.apps.todolist.repository.TodoSectionRepository;
import folti.apps.todolist.repository.TodoTaskRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

@RequiredArgsConstructor
@Service
public class TodoListService {
  private final TodoSectionRepository sectionRepository;
  private final TodoTaskRepository taskRepository;
  private final TodoListMapper mapper;

  public TodoBoardDto getBoard() {
    return new TodoBoardDto(
      sectionRepository.findAllByOrderByIdAsc(),
      taskRepository.findAllByDoneFalseOrderByPositionAscIdAsc()
    );
  }

  @Transactional
  public TodoSection createSection(UpsertTodoSectionDto dto) {
    var section = mapper.createSectionFromDto(new UpsertTodoSectionDto(normalizeName(dto.name())));
    return sectionRepository.save(section);
  }

  @Transactional
  public TodoSection updateSection(Long id, UpsertTodoSectionDto dto) {
    var section = findSection(id);
    mapper.updateSectionFromDto(new UpsertTodoSectionDto(normalizeName(dto.name())), section);
    return sectionRepository.save(section);
  }

  @Transactional
  public void deleteSection(Long id) {
    taskRepository.deleteAllBySectionId(id);
    sectionRepository.deleteById(id);
  }

  @Transactional
  public TodoTask createTask(Long sectionId, UpsertTodoTaskDto dto) {
    findSection(sectionId);
    var task = mapper.createTaskFromDto(new UpsertTodoTaskDto(normalizeName(dto.name())));
    task.setSectionId(sectionId);
    task.setPosition(taskRepository.findMaxPosition(sectionId) + 1);
    return taskRepository.save(task);
  }

  @Transactional
  public TodoTask updateTask(Long id, UpsertTodoTaskDto dto) {
    var task = findTask(id);
    mapper.updateTaskFromDto(new UpsertTodoTaskDto(normalizeName(dto.name())), task);
    return taskRepository.save(task);
  }

  @Transactional
  public void updateTaskDoneStatus(Long id, UpdateTodoTaskDoneStatusDto dto) {
    var task = findTask(id);
    mapper.updateTaskDoneStatus(dto, task);
    taskRepository.save(task);
  }

  @Transactional
  public void moveTask(Long id, MoveTodoTaskDto dto) {
    var task = findTask(id);
    var targetSectionId = findSection(dto.sectionId()).getId();
    var sourceSectionId = task.getSectionId();

    var targetTasks = new ArrayList<>(taskRepository.findAllBySectionIdAndDoneFalseOrderByPositionAscIdAsc(targetSectionId));
    targetTasks.removeIf((e) -> e.getId().equals(task.getId()));
    var index = Math.max(0, Math.min(dto.index(), targetTasks.size()));
    targetTasks.add(index, task);

    task.setSectionId(targetSectionId);
    renumber(targetTasks);

    if (!Objects.equals(sourceSectionId, targetSectionId)) {
      renumber(taskRepository.findAllBySectionIdAndDoneFalseOrderByPositionAscIdAsc(sourceSectionId)
        .stream()
        .filter((e) -> !e.getId().equals(task.getId()))
        .toList());
    }
  }

  @Transactional
  public void deleteTask(Long id) {
    taskRepository.deleteById(id);
  }

  private void renumber(List<TodoTask> tasks) {
    for (var i = 0; i < tasks.size(); i++) {
      tasks.get(i).setPosition(i);
    }
    taskRepository.saveAll(tasks);
  }

  private TodoSection findSection(Long id) {
    return sectionRepository
      .findById(id)
      .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
  }

  private TodoTask findTask(Long id) {
    return taskRepository
      .findById(id)
      .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
  }

  private String normalizeName(String name) {
    var normalized = name == null ? "" : name.trim();
    if (normalized.isEmpty()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Nazwa jest wymagana.");
    }
    return normalized;
  }
}
