package folti.apps.homebudget.dto;

import folti.apps.shared.ts.TsType;

import java.time.LocalDate;

@TsType
public record CreateHomeBudgetPeriodDto(LocalDate startDate, LocalDate endDate) {}
