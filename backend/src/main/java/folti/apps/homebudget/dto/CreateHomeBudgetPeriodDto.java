package folti.apps.homebudget.dto;

import folti.shared.ts.TsType;

import java.time.LocalDate;

@TsType
public record CreateHomeBudgetPeriodDto(LocalDate startDate, LocalDate endDate) {}
