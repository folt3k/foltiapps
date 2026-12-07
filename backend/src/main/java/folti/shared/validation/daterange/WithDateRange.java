package folti.shared.validation.daterange;

import java.time.LocalDate;

public interface WithDateRange {
  LocalDate getStartDate();
  LocalDate getEndDate();
}
