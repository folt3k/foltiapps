package folti.apps.todolist.dto;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;

class TodoListDtoValidationTest {
  private static Validator validator;

  @BeforeAll
  static void setUpValidator() {
    validator = Validation.buildDefaultValidatorFactory().getValidator();
  }

  @ParameterizedTest
  @NullAndEmptySource
  @ValueSource(strings = {"   ", "\t\n"})
  void sectionRejectsBlankName(String name) {
    assertThat(validator.validate(new UpsertTodoSectionDto(name)))
      .extracting(ConstraintViolation::getMessage)
      .containsExactly("Nazwa jest wymagana.");
  }

  @ParameterizedTest
  @NullAndEmptySource
  @ValueSource(strings = {"   ", "\t\n"})
  void taskRejectsBlankName(String name) {
    assertThat(validator.validate(new UpsertTodoTaskDto(name)))
      .extracting(ConstraintViolation::getMessage)
      .containsExactly("Nazwa jest wymagana.");
  }

  @Test
  void rejectsTooLongNames() {
    assertThat(validator.validate(new UpsertTodoSectionDto("a".repeat(256))))
      .extracting(ConstraintViolation::getMessage)
      .containsExactly("Nazwa jest za długa.");
    assertThat(validator.validate(new UpsertTodoTaskDto("a".repeat(256))))
      .extracting(ConstraintViolation::getMessage)
      .containsExactly("Nazwa jest za długa.");
  }

  @Test
  void trimsNamesAndAcceptsMaxLength() {
    var section = new UpsertTodoSectionDto("  " + "a".repeat(255) + "  ");
    var task = new UpsertTodoTaskDto("  Zadanie  ");

    assertThat(section.name()).isEqualTo("a".repeat(255));
    assertThat(task.name()).isEqualTo("Zadanie");
    assertThat(validator.validate(section)).isEmpty();
    assertThat(validator.validate(task)).isEmpty();
  }

  @Test
  void moveTaskRequiresSection() {
    assertThat(validator.validate(new MoveTodoTaskDto(null, 0)))
      .extracting(ConstraintViolation::getMessage)
      .containsExactly("Sekcja jest wymagana.");
    assertThat(validator.validate(new MoveTodoTaskDto(1L, 0))).isEmpty();
  }
}
