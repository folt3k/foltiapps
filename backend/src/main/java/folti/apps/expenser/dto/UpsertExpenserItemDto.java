package folti.apps.expenser.dto;

import folti.shared.ts.TsType;

@TsType
public record UpsertExpenserItemDto(String name, long value) {}
