package folti.apps.homebudget.dto;

import folti.apps.homebudget.entity.HomeBudgetCategory;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;

class UpsertHomeBudgetItemDtoValidationTest {
  private static Validator validator;

  @BeforeAll
  static void setUpValidator() {
    validator = Validation.buildDefaultValidatorFactory().getValidator();
  }

  private static String constraint(ConstraintViolation<?> violation) {
    return violation.getConstraintDescriptor().getAnnotation().annotationType().getSimpleName();
  }

  private static void assertSingleViolation(UpsertHomeBudgetItemDto dto, String constraint) {
    assertThat(validator.validate(dto)).extracting(UpsertHomeBudgetItemDtoValidationTest::constraint).containsExactly(constraint);
  }

  @ParameterizedTest
  @NullAndEmptySource
  @ValueSource(strings = {"   ", "\t\n"})
  void rejectsBlankName(String name) {
    assertSingleViolation(new UpsertHomeBudgetItemDto(name, BigDecimal.TEN, HomeBudgetCategory.FIXED_COSTS), "NotBlank");
  }

  @Test
  void rejectsTooLongName() {
    assertSingleViolation(
      new UpsertHomeBudgetItemDto("a".repeat(256), BigDecimal.ONE, HomeBudgetCategory.FIXED_COSTS),
      "Size"
    );
  }

  @Test
  void acceptsNameWithMaxLengthAfterTrim() {
    var dto = new UpsertHomeBudgetItemDto("  " + "a".repeat(255) + "  ", BigDecimal.ONE, HomeBudgetCategory.FIXED_COSTS);

    assertThat(dto.name()).isEqualTo("a".repeat(255));
    assertThat(validator.validate(dto)).isEmpty();
  }

  @ParameterizedTest
  @ValueSource(strings = {"0", "0.00", "-1", "-0.01", "0.004", "0.001", "-0.004"})
  void rejectsNonPositiveOrRoundedToZeroAmount(String amount) {
    assertSingleViolation(
      new UpsertHomeBudgetItemDto("A", new BigDecimal(amount), HomeBudgetCategory.FIXED_COSTS),
      "DecimalMin"
    );
  }

  @Test
  void rejectsNullAmount() {
    assertSingleViolation(new UpsertHomeBudgetItemDto("A", null, HomeBudgetCategory.FIXED_COSTS), "NotNull");
  }

  @ParameterizedTest
  @ValueSource(strings = {"9999999999.995", "10000000000", "1E+20"})
  void rejectsTooLargeAmount(String amount) {
    assertSingleViolation(new UpsertHomeBudgetItemDto("A", new BigDecimal(amount), HomeBudgetCategory.FIXED_COSTS), "DecimalMax");
  }

  @ParameterizedTest
  @ValueSource(strings = {"0.005", "0.01", "9999999999.99", "9999999999.994"})
  void acceptsAmountsWithinRange(String amount) {
    assertThat(validator.validate(new UpsertHomeBudgetItemDto("A", new BigDecimal(amount), HomeBudgetCategory.FIXED_COSTS))).isEmpty();
  }

  @Test
  void rejectsMissingCategory() {
    assertSingleViolation(new UpsertHomeBudgetItemDto("A", BigDecimal.ONE, null), "NotNull");
  }
}
