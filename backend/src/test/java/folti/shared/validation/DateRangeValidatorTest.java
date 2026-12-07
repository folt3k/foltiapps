package folti.shared.validation;

import folti.shared.validation.daterange.DateRangeValidator;
import folti.shared.validation.daterange.WithDateRange;
import jakarta.validation.ConstraintValidatorContext;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.RETURNS_DEEP_STUBS;
import static org.mockito.Mockito.mock;

class DateRangeValidatorTest {
  private record Range(LocalDate start, LocalDate end) implements WithDateRange {
    @Override
    public LocalDate getStartDate() {
      return start;
    }

    @Override
    public LocalDate getEndDate() {
      return end;
    }
  }

  private final DateRangeValidator validator = new DateRangeValidator();

  @ParameterizedTest
  @CsvSource(value = {
    "2026-10-13, 2026-11-14, true",
    "2026-11-15, 2026-11-15, true",
    "2026-11-15, 2026-11-14, false",
    "null, 2026-11-14, true",
    "2026-11-15, null, true",
    "null, null, true"
  }, nullValues = "null")
  void validatesDateOrder(LocalDate start, LocalDate end, boolean expected) {
    var context = mock(ConstraintValidatorContext.class, RETURNS_DEEP_STUBS);

    assertThat(validator.isValid(new Range(start, end), context)).isEqualTo(expected);
  }

  @Test
  void acceptsNullValue() {
    assertThat(validator.isValid(null, null)).isTrue();
  }
}
