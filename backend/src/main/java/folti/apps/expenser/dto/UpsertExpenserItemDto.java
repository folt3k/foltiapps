package folti.apps.expenser.dto;

import folti.shared.ts.TsType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@TsType
public record UpsertExpenserItemDto(
  @NotBlank @Size(max = 255) String name,
  long value
) {
  public UpsertExpenserItemDto {
    name = name == null ? null : name.strip();
  }
}
