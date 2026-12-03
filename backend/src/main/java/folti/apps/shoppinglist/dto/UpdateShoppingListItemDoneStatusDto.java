package folti.apps.shoppinglist.dto;

import folti.shared.ts.TsType;

@TsType
public record UpdateShoppingListItemDoneStatusDto(boolean isDone) {}
