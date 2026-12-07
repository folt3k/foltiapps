package folti.apps.shoppinglist.dto;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;

class UpsertShoppingListItemDtoValidationTest {
  private static Validator validator;

  @BeforeAll
  static void setUpValidator() {
    validator = Validation.buildDefaultValidatorFactory().getValidator();
  }

  @ParameterizedTest
  @NullAndEmptySource
  @ValueSource(strings = {"   ", "\t\n"})
  void rejectsBlankName(String name) {
    var violations = validator.validate(new UpsertShoppingListItemDto(name));

    assertThat(violations).extracting(ConstraintViolation::getMessage).containsExactly("Nazwa jest wymagana.");
  }

  @Test
  void rejectsTooLongName() {
    var violations = validator.validate(new UpsertShoppingListItemDto("a".repeat(256)));

    assertThat(violations).extracting(ConstraintViolation::getMessage).containsExactly("Nazwa jest za długa.");
  }

  @Test
  void acceptsNameWithMaxLengthAfterTrim() {
    var dto = new UpsertShoppingListItemDto("  " + "a".repeat(255) + "  ");

    assertThat(dto.name()).isEqualTo("a".repeat(255));
    assertThat(validator.validate(dto)).isEmpty();
  }

  @Test
  void trimsName() {
    assertThat(new UpsertShoppingListItemDto("  Mleko  ").name()).isEqualTo("Mleko");
  }
}
