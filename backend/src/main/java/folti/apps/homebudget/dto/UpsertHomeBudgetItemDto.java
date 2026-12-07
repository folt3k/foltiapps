package folti.apps.homebudget.dto;

import folti.apps.homebudget.entity.HomeBudgetCategory;
import folti.shared.ts.TsType;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

@TsType
public record UpsertHomeBudgetItemDto(
  @NotBlank @Size(max = 255) String name,
  @NotNull
  @DecimalMin(value = "0.005")
  @DecimalMax(value = "9999999999.995", inclusive = false)
  BigDecimal amount,
  @NotNull HomeBudgetCategory category
) {
  public UpsertHomeBudgetItemDto {
    name = name == null ? null : name.strip();
  }
}
