package folti.apps.homebudget.dto;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;

class CreateHomeBudgetPeriodDtoValidationTest {
  private static Validator validator;

  @BeforeAll
  static void setUpValidator() {
    validator = Validation.buildDefaultValidatorFactory().getValidator();
  }

  private static String constraint(ConstraintViolation<?> violation) {
    return violation.getConstraintDescriptor().getAnnotation().annotationType().getSimpleName();
  }

  @ParameterizedTest
  @CsvSource(value = {
    "null, 2026-11-14",
    "2026-10-13, null",
    "null, null"
  }, nullValues = "null")
  void rejectsMissingDates(LocalDate start, LocalDate end) {
    assertThat(validator.validate(new CreateHomeBudgetPeriodDto(start, end)))
      .extracting(CreateHomeBudgetPeriodDtoValidationTest::constraint)
      .isNotEmpty()
      .containsOnly("NotNull");
  }

  @Test
  void rejectsStartAfterEnd() {
    assertThat(validator.validate(new CreateHomeBudgetPeriodDto(LocalDate.of(2026, 11, 15), LocalDate.of(2026, 11, 14))))
      .extracting(ConstraintViolation::getMessage)
      .containsExactly("Data początku musi być wcześniejsza lub równa dacie końca.");
  }

  @ParameterizedTest
  @CsvSource({
    "2026-10-13, 2026-11-14",
    "2026-11-15, 2026-11-15"
  })
  void acceptsValidRange(LocalDate start, LocalDate end) {
    assertThat(validator.validate(new CreateHomeBudgetPeriodDto(start, end))).isEmpty();
  }
}
