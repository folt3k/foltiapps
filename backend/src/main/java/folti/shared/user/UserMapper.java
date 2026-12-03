package folti.shared.user;

import folti.shared.family.dto.FamilyDto;
import folti.shared.family.entity.Family;
import folti.shared.user.dto.CurrentUserDto;
import folti.shared.user.entity.User;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.ReportingPolicy;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE)
public interface UserMapper {
  FamilyDto toFamilyDto(Family family);

  @Mapping(target = "id", source = "user.id")
  @Mapping(target = "name", source = "user.name")
  @Mapping(target = "email", source = "user.email")
  @Mapping(target = "family", source = "family")
  CurrentUserDto toCurrentUserDto(User user, Family family);
}
