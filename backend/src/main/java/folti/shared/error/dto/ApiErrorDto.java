package folti.shared.error.dto;

import folti.shared.ts.TsType;

@TsType
public record ApiErrorDto(int status, String message) {}
