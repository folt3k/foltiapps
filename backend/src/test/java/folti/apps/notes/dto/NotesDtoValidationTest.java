package folti.apps.notes.dto;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class NotesDtoValidationTest {
  private static final Map<String, Object> DOC = Map.of("type", "doc");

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
  void normalizesBlankTitleToNull(String title) {
    var create = new CreateNoteDto(title, DOC, false);
    var upsert = new UpsertNoteDto(title, DOC);

    assertThat(create.title()).isNull();
    assertThat(upsert.title()).isNull();
    assertThat(validator.validate(create)).isEmpty();
    assertThat(validator.validate(upsert)).isEmpty();
  }

  @Test
  void stripsTitle() {
    assertThat(new CreateNoteDto("  Shopping \n", DOC, false).title()).isEqualTo("Shopping");
    assertThat(new UpsertNoteDto("\tShopping  ", DOC).title()).isEqualTo("Shopping");
  }

  @Test
  void acceptsMaxLengthTitleAfterStripping() {
    var title = "  " + "a".repeat(255) + "  ";

    assertThat(validator.validate(new CreateNoteDto(title, DOC, false))).isEmpty();
    assertThat(validator.validate(new UpsertNoteDto(title, DOC))).isEmpty();
  }

  @Test
  void rejectsTooLongTitle() {
    var title = "a".repeat(256);

    assertThat(validator.validate(new CreateNoteDto(title, DOC, false)))
      .extracting(NotesDtoValidationTest::constraint)
      .containsExactly("Size");
    assertThat(validator.validate(new UpsertNoteDto(title, DOC)))
      .extracting(NotesDtoValidationTest::constraint)
      .containsExactly("Size");
  }

  @Test
  void rejectsMissingContent() {
    assertThat(validator.validate(new CreateNoteDto("Title", null, true)))
      .extracting(NotesDtoValidationTest::constraint)
      .containsExactly("NotNull");
    assertThat(validator.validate(new UpsertNoteDto("Title", null)))
      .extracting(NotesDtoValidationTest::constraint)
      .containsExactly("NotNull");
  }
}
