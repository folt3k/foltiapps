package folti.apps.todolist;

import folti.apps.todolist.dto.*;
import folti.apps.todolist.entity.TodoSection;
import folti.apps.todolist.entity.TodoTask;
import folti.apps.todolist.repository.TodoSectionRepository;
import folti.apps.todolist.repository.TodoTaskRepository;
import folti.shared.user.CurrentUserProvider;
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
  private final CurrentUserProvider currentUserProvider;

  public TodoBoardDto getBoard() {
    var familyId = currentUserProvider.currentFamilyId();
    return new TodoBoardDto(
      sectionRepository.findAllByFamilyIdOrderByPositionAsc(familyId),
      taskRepository.findAllByFamilyIdAndDoneFalseOrderByPositionAsc(familyId)
    );
  }

  @Transactional
  public TodoSection createSection(UpsertTodoSectionDto dto) {
    var familyId = currentUserProvider.currentFamilyId();
    var section = mapper.createSectionFromDto(dto);
    section.setFamilyId(familyId);
    section.setPosition(sectionRepository.findMaxPosition(familyId) + 1);
    return sectionRepository.save(section);
  }

  @Transactional
  public TodoSection updateSection(Long id, UpsertTodoSectionDto dto) {
    var section = findSection(id, currentUserProvider.currentFamilyId());
    mapper.updateSectionFromDto(dto, section);
    return sectionRepository.save(section);
  }

  @Transactional
  public void deleteSection(Long id) {
    var section = findSection(id, currentUserProvider.currentFamilyId());
    taskRepository.deleteAllBySectionId(section.getId());
    sectionRepository.delete(section);
  }

  @Transactional
  public void moveSection(Long id, MoveTodoSectionDto dto) {
    var familyId = currentUserProvider.currentFamilyId();
    var section = findSection(id, familyId);
    var sections = new ArrayList<>(sectionRepository.findAllByFamilyIdOrderByPositionAsc(familyId));
    sections.removeIf((e) -> e.getId().equals(section.getId()));
    sections.add(Math.max(0, Math.min(dto.index(), sections.size())), section);
    for (var i = 0; i < sections.size(); i++) {
      sections.get(i).setPosition(i);
    }
    sectionRepository.saveAll(sections);
  }

  @Transactional
  public TodoTask createTask(Long sectionId, UpsertTodoTaskDto dto) {
    var familyId = currentUserProvider.currentFamilyId();
    findSection(sectionId, familyId);
    var task = mapper.createTaskFromDto(dto);
    task.setSectionId(sectionId);
    task.setFamilyId(familyId);
    task.setPosition(taskRepository.findMaxPosition(sectionId) + 1);
    return taskRepository.save(task);
  }

  @Transactional
  public TodoTask updateTask(Long id, UpsertTodoTaskDto dto) {
    var task = findTask(id, currentUserProvider.currentFamilyId());
    mapper.updateTaskFromDto(dto, task);
    return taskRepository.save(task);
  }

  @Transactional
  public void updateTaskDoneStatus(Long id, UpdateTodoTaskDoneStatusDto dto) {
    var task = findTask(id, currentUserProvider.currentFamilyId());
    mapper.updateTaskDoneStatus(dto, task);
    taskRepository.save(task);
  }

  @Transactional
  public void moveTask(Long id, MoveTodoTaskDto dto) {
    var familyId = currentUserProvider.currentFamilyId();
    var task = findTask(id, familyId);
    var targetSectionId = findSection(dto.sectionId(), familyId).getId();
    var sourceSectionId = task.getSectionId();

    var targetTasks = new ArrayList<>(taskRepository.findAllBySectionIdAndDoneFalseOrderByPositionAsc(targetSectionId));
    targetTasks.removeIf((e) -> e.getId().equals(task.getId()));
    var index = Math.max(0, Math.min(dto.index(), targetTasks.size()));
    targetTasks.add(index, task);

    task.setSectionId(targetSectionId);
    renumber(targetTasks);

    if (!Objects.equals(sourceSectionId, targetSectionId)) {
      renumber(taskRepository.findAllBySectionIdAndDoneFalseOrderByPositionAsc(sourceSectionId)
        .stream()
        .filter((e) -> !e.getId().equals(task.getId()))
        .toList());
    }
  }

  @Transactional
  public void deleteTask(Long id) {
    taskRepository.deleteByIdAndFamilyId(id, currentUserProvider.currentFamilyId());
  }

  private void renumber(List<TodoTask> tasks) {
    for (var i = 0; i < tasks.size(); i++) {
      tasks.get(i).setPosition(i);
    }
    taskRepository.saveAll(tasks);
  }

  private TodoSection findSection(Long id, Long familyId) {
    return sectionRepository
      .findByIdAndFamilyId(id, familyId)
      .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
  }

  private TodoTask findTask(Long id, Long familyId) {
    return taskRepository
      .findByIdAndFamilyId(id, familyId)
      .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
  }
}
