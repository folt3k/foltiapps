package folti.apps.expenser.dto;

import folti.apps.shared.ts.TsType;

@TsType
public record UpdateExpenserItemDoneStatusDto(boolean isDone) {}
