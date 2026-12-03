package folti.apps.homebudget.dto;

import folti.apps.homebudget.entity.HomeBudgetCategory;
import folti.shared.ts.TsType;

import java.math.BigDecimal;

@TsType
public record UpsertHomeBudgetItemDto(String name, BigDecimal amount, HomeBudgetCategory category) {}
