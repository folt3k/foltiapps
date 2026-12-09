package folti.apps.todolist;

import folti.apps.todolist.dto.MoveTodoSectionDto;
import folti.apps.todolist.dto.MoveTodoTaskDto;
import folti.apps.todolist.dto.UpdateTodoTaskDoneStatusDto;
import folti.apps.todolist.dto.UpsertTodoSectionDto;
import folti.apps.todolist.dto.UpsertTodoTaskDto;
import folti.apps.todolist.entity.TodoSection;
import folti.apps.todolist.entity.TodoTask;
import folti.apps.todolist.repository.TodoSectionRepository;
import folti.apps.todolist.repository.TodoTaskRepository;
import folti.shared.user.CurrentUserProvider;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TodoListServiceTest {
  private static final Long FAMILY_ID = 10L;

  @Mock
  private TodoSectionRepository sectionRepository;

  @Mock
  private TodoTaskRepository taskRepository;

  @Mock
  private CurrentUserProvider currentUserProvider;

  private TodoListService service;

  @BeforeEach
  void setUp() {
    service = new TodoListService(sectionRepository, taskRepository, new TodoListMapperImpl(), currentUserProvider);
    lenient().when(currentUserProvider.currentFamilyId()).thenReturn(FAMILY_ID);
  }

  private static TodoSection section(Long id, String name) {
    var section = new TodoSection();
    section.setId(id);
    section.setName(name);
    section.setFamilyId(FAMILY_ID);
    return section;
  }

  private static TodoTask task(Long id, Long sectionId, int position) {
    var task = new TodoTask();
    task.setId(id);
    task.setName("Task " + id);
    task.setSectionId(sectionId);
    task.setPosition(position);
    task.setFamilyId(FAMILY_ID);
    return task;
  }

  private static void assertNotFound(Runnable action) {
    assertThatThrownBy(action::run)
      .isInstanceOfSatisfying(ResponseStatusException.class, e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
  }

  @Test
  void getBoardReturnsFamilySectionsAndOpenTasks() {
    var sections = List.of(section(1L, "Dom"));
    var tasks = List.of(task(5L, 1L, 0));
    when(sectionRepository.findAllByFamilyIdOrderByPositionAsc(FAMILY_ID)).thenReturn(sections);
    when(taskRepository.findAllByFamilyIdAndDoneFalseOrderByPositionAsc(FAMILY_ID)).thenReturn(tasks);

    var board = service.getBoard();

    assertThat(board.sections()).isSameAs(sections);
    assertThat(board.tasks()).isSameAs(tasks);
  }

  @Test
  void createSectionAssignsFamilyAndTrimsName() {
    when(sectionRepository.save(any(TodoSection.class))).thenAnswer(inv -> inv.getArgument(0));

    var result = service.createSection(new UpsertTodoSectionDto("  Dom  "));

    assertThat(result.getName()).isEqualTo("Dom");
    assertThat(result.getFamilyId()).isEqualTo(FAMILY_ID);
  }

  @Test
  void createSectionAssignsNextPosition() {
    when(sectionRepository.findMaxPosition(FAMILY_ID)).thenReturn(2);
    when(sectionRepository.save(any(TodoSection.class))).thenAnswer(inv -> inv.getArgument(0));

    var result = service.createSection(new UpsertTodoSectionDto("Dom"));

    assertThat(result.getPosition()).isEqualTo(3);
  }

  @Test
  void moveSectionReordersFamilySections() {
    var first = section(1L, "Dom");
    var second = section(2L, "Praca");
    var third = section(3L, "Ogród");
    when(sectionRepository.findByIdAndFamilyId(3L, FAMILY_ID)).thenReturn(Optional.of(third));
    when(sectionRepository.findAllByFamilyIdOrderByPositionAsc(FAMILY_ID)).thenReturn(List.of(first, second, third));

    service.moveSection(3L, new MoveTodoSectionDto(0));

    assertThat(third.getPosition()).isZero();
    assertThat(first.getPosition()).isEqualTo(1);
    assertThat(second.getPosition()).isEqualTo(2);
    verify(sectionRepository).saveAll(List.of(third, first, second));
  }

  @Test
  void moveSectionClampsIndexToBounds() {
    var first = section(1L, "Dom");
    var second = section(2L, "Praca");
    when(sectionRepository.findByIdAndFamilyId(1L, FAMILY_ID)).thenReturn(Optional.of(first));
    when(sectionRepository.findAllByFamilyIdOrderByPositionAsc(FAMILY_ID)).thenReturn(List.of(first, second));

    service.moveSection(1L, new MoveTodoSectionDto(10));

    assertThat(second.getPosition()).isZero();
    assertThat(first.getPosition()).isEqualTo(1);
  }

  @Test
  void moveSectionReturnsNotFoundForForeignSection() {
    when(sectionRepository.findByIdAndFamilyId(1L, FAMILY_ID)).thenReturn(Optional.empty());

    assertNotFound(() -> service.moveSection(1L, new MoveTodoSectionDto(0)));
    verify(sectionRepository, never()).saveAll(anyList());
  }

  @Test
  void updateSectionChangesFamilySection() {
    var existing = section(1L, "Stara");
    when(sectionRepository.findByIdAndFamilyId(1L, FAMILY_ID)).thenReturn(Optional.of(existing));
    when(sectionRepository.save(existing)).thenReturn(existing);

    var result = service.updateSection(1L, new UpsertTodoSectionDto(" Nowa "));

    assertThat(result.getName()).isEqualTo("Nowa");
    assertThat(result.getFamilyId()).isEqualTo(FAMILY_ID);
  }

  @Test
  void updateSectionReturnsNotFoundForForeignSection() {
    when(sectionRepository.findByIdAndFamilyId(1L, FAMILY_ID)).thenReturn(Optional.empty());

    assertNotFound(() -> service.updateSection(1L, new UpsertTodoSectionDto("Nowa")));
    verify(sectionRepository, never()).save(any());
  }

  @Test
  void deleteSectionDeletesFamilySectionWithTasks() {
    var existing = section(1L, "Dom");
    when(sectionRepository.findByIdAndFamilyId(1L, FAMILY_ID)).thenReturn(Optional.of(existing));

    service.deleteSection(1L);

    verify(taskRepository).deleteAllBySectionId(1L);
    verify(sectionRepository).delete(existing);
  }

  @Test
  void deleteSectionReturnsNotFoundForForeignSection() {
    when(sectionRepository.findByIdAndFamilyId(1L, FAMILY_ID)).thenReturn(Optional.empty());

    assertNotFound(() -> service.deleteSection(1L));
    verify(taskRepository, never()).deleteAllBySectionId(any());
    verify(sectionRepository, never()).delete(any());
  }

  @Test
  void createTaskAssignsFamilySectionAndNextPosition() {
    when(sectionRepository.findByIdAndFamilyId(1L, FAMILY_ID)).thenReturn(Optional.of(section(1L, "Dom")));
    when(taskRepository.findMaxPosition(1L)).thenReturn(2);
    when(taskRepository.save(any(TodoTask.class))).thenAnswer(inv -> inv.getArgument(0));

    var result = service.createTask(1L, new UpsertTodoTaskDto(" Vacuum "));

    assertThat(result.getName()).isEqualTo("Vacuum");
    assertThat(result.getSectionId()).isEqualTo(1L);
    assertThat(result.getFamilyId()).isEqualTo(FAMILY_ID);
    assertThat(result.getPosition()).isEqualTo(3);
    verify(currentUserProvider, times(1)).currentFamilyId();
  }

  @Test
  void createTaskReturnsNotFoundForForeignSection() {
    when(sectionRepository.findByIdAndFamilyId(1L, FAMILY_ID)).thenReturn(Optional.empty());

    assertNotFound(() -> service.createTask(1L, new UpsertTodoTaskDto("Vacuum")));
    verify(taskRepository, never()).save(any());
  }

  @Test
  void updateTaskChangesFamilyTask() {
    var existing = task(5L, 1L, 0);
    when(taskRepository.findByIdAndFamilyId(5L, FAMILY_ID)).thenReturn(Optional.of(existing));
    when(taskRepository.save(existing)).thenReturn(existing);

    var result = service.updateTask(5L, new UpsertTodoTaskDto(" Nowe "));

    assertThat(result.getName()).isEqualTo("Nowe");
    assertThat(result.getFamilyId()).isEqualTo(FAMILY_ID);
    assertThat(result.getSectionId()).isEqualTo(1L);
  }

  @Test
  void updateTaskReturnsNotFoundForForeignTask() {
    when(taskRepository.findByIdAndFamilyId(5L, FAMILY_ID)).thenReturn(Optional.empty());

    assertNotFound(() -> service.updateTask(5L, new UpsertTodoTaskDto("Nowe")));
    verify(taskRepository, never()).save(any());
  }

  @Test
  void updateTaskDoneStatusChangesFamilyTask() {
    var existing = task(5L, 1L, 0);
    when(taskRepository.findByIdAndFamilyId(5L, FAMILY_ID)).thenReturn(Optional.of(existing));

    service.updateTaskDoneStatus(5L, new UpdateTodoTaskDoneStatusDto(true));

    verify(taskRepository).save(existing);
    assertThat(existing.isDone()).isTrue();
  }

  @Test
  void updateTaskDoneStatusReturnsNotFoundForForeignTask() {
    when(taskRepository.findByIdAndFamilyId(5L, FAMILY_ID)).thenReturn(Optional.empty());

    assertNotFound(() -> service.updateTaskDoneStatus(5L, new UpdateTodoTaskDoneStatusDto(true)));
    verify(taskRepository, never()).save(any());
  }

  @Test
  void moveTaskMovesFamilyTaskBetweenSectionsAndRenumbers() {
    var moved = task(5L, 1L, 0);
    var sourceOther = task(6L, 1L, 1);
    var target = task(7L, 2L, 0);
    when(taskRepository.findByIdAndFamilyId(5L, FAMILY_ID)).thenReturn(Optional.of(moved));
    when(sectionRepository.findByIdAndFamilyId(2L, FAMILY_ID)).thenReturn(Optional.of(section(2L, "Praca")));
    when(taskRepository.findAllBySectionIdAndDoneFalseOrderByPositionAsc(2L)).thenReturn(new ArrayList<>(List.of(target)));
    when(taskRepository.findAllBySectionIdAndDoneFalseOrderByPositionAsc(1L)).thenReturn(List.of(moved, sourceOther));

    service.moveTask(5L, new MoveTodoTaskDto(2L, 0));

    assertThat(moved.getSectionId()).isEqualTo(2L);
    assertThat(moved.getPosition()).isZero();
    assertThat(target.getPosition()).isEqualTo(1);
    assertThat(sourceOther.getPosition()).isZero();
    verify(currentUserProvider, times(1)).currentFamilyId();
  }

  @Test
  void moveTaskReturnsNotFoundForForeignTask() {
    when(taskRepository.findByIdAndFamilyId(5L, FAMILY_ID)).thenReturn(Optional.empty());

    assertNotFound(() -> service.moveTask(5L, new MoveTodoTaskDto(2L, 0)));
    verify(taskRepository, never()).saveAll(anyList());
  }

  @Test
  void moveTaskReturnsNotFoundForForeignTargetSection() {
    when(taskRepository.findByIdAndFamilyId(5L, FAMILY_ID)).thenReturn(Optional.of(task(5L, 1L, 0)));
    when(sectionRepository.findByIdAndFamilyId(2L, FAMILY_ID)).thenReturn(Optional.empty());

    assertNotFound(() -> service.moveTask(5L, new MoveTodoTaskDto(2L, 0)));
    verify(taskRepository, never()).saveAll(anyList());
  }

  @Test
  void deleteTaskDeletesOnlyWithinFamily() {
    when(taskRepository.deleteByIdAndFamilyId(5L, FAMILY_ID)).thenReturn(1L);

    service.deleteTask(5L);

    verify(taskRepository).deleteByIdAndFamilyId(5L, FAMILY_ID);
    verify(taskRepository, never()).deleteById(any());
  }

  @Test
  void deleteTaskReturnsNotFoundWhenNothingDeleted() {
    when(taskRepository.deleteByIdAndFamilyId(5L, FAMILY_ID)).thenReturn(0L);

    assertThatThrownBy(() -> service.deleteTask(5L))
      .isInstanceOfSatisfying(ResponseStatusException.class, e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
  }
}
