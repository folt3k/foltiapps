package folti.apps.homebudget.dto;

import folti.shared.ts.TsType;
import folti.shared.validation.daterange.DateRange;
import folti.shared.validation.daterange.WithDateRange;
import jakarta.validation.constraints.NotNull;
import lombok.Value;

import java.time.LocalDate;

@TsType
@DateRange
@Value
public class CreateHomeBudgetPeriodDto implements WithDateRange {
  @NotNull LocalDate startDate;
  @NotNull LocalDate endDate;
}
