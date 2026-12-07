package folti.shared.validation.daterange;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

@Documented
@Constraint(validatedBy = DateRangeValidator.class)
@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
public @interface DateRange {
  String message() default "Data początku musi być wcześniejsza lub równa dacie końca.";

  Class<?>[] groups() default {};

  Class<? extends Payload>[] payload() default {};
}
