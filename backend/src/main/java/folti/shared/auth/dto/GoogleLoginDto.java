package folti.shared.auth.dto;

import folti.shared.ts.TsType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@TsType
public record GoogleLoginDto(@NotBlank @Size(max = 8192) String credential) {}
