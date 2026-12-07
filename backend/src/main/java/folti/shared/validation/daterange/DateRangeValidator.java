package folti.shared.validation.daterange;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

public class DateRangeValidator implements ConstraintValidator<DateRange, WithDateRange> {
  @Override
  public boolean isValid(WithDateRange value, ConstraintValidatorContext context) {
    if (value == null || value.getStartDate() == null || value.getEndDate() == null) {
      return true;
    }
    return !value.getStartDate().isAfter(value.getEndDate());
  }
}
