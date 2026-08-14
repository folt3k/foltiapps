package folti.apps.expenser.dto;

import folti.apps.shared.ts.TsType;

@TsType
public record CreateExpenserItemDto(String name, long value) {}
