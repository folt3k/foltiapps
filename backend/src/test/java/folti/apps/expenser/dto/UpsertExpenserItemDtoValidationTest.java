package folti.apps.expenser.dto;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;

class UpsertExpenserItemDtoValidationTest {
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
  void rejectsBlankName(String name) {
    var violations = validator.validate(new UpsertExpenserItemDto(name, 10));

    assertThat(violations).extracting(UpsertExpenserItemDtoValidationTest::constraint).containsExactly("NotBlank");
  }

  @Test
  void rejectsTooLongName() {
    var violations = validator.validate(new UpsertExpenserItemDto("a".repeat(256), 10));

    assertThat(violations).extracting(UpsertExpenserItemDtoValidationTest::constraint).containsExactly("Size");
  }

  @Test
  void acceptsNameWithMaxLengthAfterTrimAndAnyValue() {
    var dto = new UpsertExpenserItemDto("  " + "a".repeat(255) + "  ", -5);

    assertThat(dto.name()).isEqualTo("a".repeat(255));
    assertThat(validator.validate(dto)).isEmpty();
  }
}
