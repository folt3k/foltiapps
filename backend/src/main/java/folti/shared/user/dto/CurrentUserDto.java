package folti.shared.user.dto;

import folti.shared.family.dto.FamilyDto;
import folti.shared.ts.TsType;

@TsType
public record CurrentUserDto(Long id, String name, String email, FamilyDto family) {}
