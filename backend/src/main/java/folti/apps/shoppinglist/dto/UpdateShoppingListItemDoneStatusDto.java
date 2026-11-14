package folti.apps.shoppinglist.dto;

import folti.apps.shared.ts.TsType;

@TsType
public record UpdateShoppingListItemDoneStatusDto(boolean isDone) {}
