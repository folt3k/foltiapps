package folti.apps.expenser;

import folti.apps.expenser.dto.UpdateExpenserItemDoneStatusDto;
import folti.apps.expenser.dto.UpsertExpenserItemDto;
import folti.apps.expenser.entity.ExpenserBudget;
import folti.apps.expenser.entity.ExpenserItem;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.ReportingPolicy;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE)
public interface ExpenserMapper {
  ExpenserItem createItemFromDto(UpsertExpenserItemDto dto);

  void updateItemFromDto(UpsertExpenserItemDto dto, @MappingTarget ExpenserItem entity);

  @Mapping(source = "isDone", target = "done")
  void updateItemDoneStatus(UpdateExpenserItemDoneStatusDto dto, @MappingTarget ExpenserItem entity);

  default long toBudgetValue(ExpenserBudget budget) {
    return budget.getValue();
  }
}
