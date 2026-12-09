package folti.shared.auth.dto;

import folti.shared.ts.TsType;

@TsType
public record AccessTokenDto(String accessToken, long expiresIn) {}
