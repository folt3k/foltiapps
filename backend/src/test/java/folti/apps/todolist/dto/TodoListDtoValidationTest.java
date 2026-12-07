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

  private static String constraint(ConstraintViolation<?> violation) {
    return violation.getConstraintDescriptor().getAnnotation().annotationType().getSimpleName();
  }

  @ParameterizedTest
  @NullAndEmptySource
  @ValueSource(strings = {"   ", "\t\n"})
  void sectionRejectsBlankName(String name) {
    assertThat(validator.validate(new UpsertTodoSectionDto(name)))
      .extracting(TodoListDtoValidationTest::constraint)
      .containsExactly("NotBlank");
  }

  @ParameterizedTest
  @NullAndEmptySource
  @ValueSource(strings = {"   ", "\t\n"})
  void taskRejectsBlankName(String name) {
    assertThat(validator.validate(new UpsertTodoTaskDto(name)))
      .extracting(TodoListDtoValidationTest::constraint)
      .containsExactly("NotBlank");
  }

  @Test
  void rejectsTooLongNames() {
    assertThat(validator.validate(new UpsertTodoSectionDto("a".repeat(256))))
      .extracting(TodoListDtoValidationTest::constraint)
      .containsExactly("Size");
    assertThat(validator.validate(new UpsertTodoTaskDto("a".repeat(256))))
      .extracting(TodoListDtoValidationTest::constraint)
      .containsExactly("Size");
  }

  @Test
  void trimsNamesAndAcceptsMaxLength() {
    var section = new UpsertTodoSectionDto("  " + "a".repeat(255) + "  ");
    var task = new UpsertTodoTaskDto("  Task  ");

    assertThat(section.name()).isEqualTo("a".repeat(255));
    assertThat(task.name()).isEqualTo("Task");
    assertThat(validator.validate(section)).isEmpty();
    assertThat(validator.validate(task)).isEmpty();
  }

  @Test
  void moveTaskRequiresSection() {
    assertThat(validator.validate(new MoveTodoTaskDto(null, 0)))
      .extracting(TodoListDtoValidationTest::constraint)
      .containsExactly("NotNull");
    assertThat(validator.validate(new MoveTodoTaskDto(1L, 0))).isEmpty();
  }
}
