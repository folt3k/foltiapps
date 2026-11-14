package folti.apps.shoppinglist;

import folti.apps.shoppinglist.dto.UpdateShoppingListItemDoneStatusDto;
import folti.apps.shoppinglist.dto.UpsertShoppingListItemDto;
import folti.apps.shoppinglist.entity.ShoppingListItem;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.ReportingPolicy;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE)
public interface ShoppingListMapper {
  ShoppingListItem createItemFromDto(UpsertShoppingListItemDto dto);

  void updateItemFromDto(UpsertShoppingListItemDto dto, @MappingTarget ShoppingListItem entity);

  @Mapping(source = "isDone", target = "done")
  void updateItemDoneStatus(UpdateShoppingListItemDoneStatusDto dto, @MappingTarget ShoppingListItem entity);
}
