package folti.apps.homebudget;

import folti.apps.homebudget.dto.UpsertHomeBudgetItemDto;
import folti.apps.homebudget.entity.HomeBudgetItem;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.ReportingPolicy;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE)
public interface HomeBudgetMapper {
  @Mapping(target = "id", ignore = true)
  @Mapping(target = "spentOn", ignore = true)
  @Mapping(target = "periodId", ignore = true)
  @Mapping(target = "familyId", ignore = true)
  HomeBudgetItem createItemFromDto(UpsertHomeBudgetItemDto dto);

  @Mapping(target = "id", ignore = true)
  @Mapping(target = "spentOn", ignore = true)
  @Mapping(target = "periodId", ignore = true)
  @Mapping(target = "familyId", ignore = true)
  void updateItemFromDto(UpsertHomeBudgetItemDto dto, @MappingTarget HomeBudgetItem entity);
}
