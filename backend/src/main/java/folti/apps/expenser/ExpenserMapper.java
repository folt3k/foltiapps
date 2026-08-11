package folti.apps.expenser;

import folti.apps.expenser.dto.CreateExpenserItemDto;
import folti.apps.expenser.entity.ExpenserBudget;
import folti.apps.expenser.entity.ExpenserItem;
import org.mapstruct.Mapper;
import org.mapstruct.ReportingPolicy;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE)
public interface ExpenserMapper {
  ExpenserItem createItemFromDto(CreateExpenserItemDto dto);

  default long toBudgetValue(ExpenserBudget budget) {
    return budget.getValue();
  };
}
