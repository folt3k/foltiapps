package folti.apps.notes.dto;

import folti.shared.ts.TsType;

@TsType
public record UpdateNotePinnedDto(boolean isPinned) {}
