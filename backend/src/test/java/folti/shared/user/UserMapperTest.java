package folti.shared.user;

import folti.shared.family.dto.FamilyDto;
import folti.shared.family.entity.Family;
import folti.shared.user.dto.CurrentUserDto;
import folti.shared.user.entity.User;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class UserMapperTest {
  private final UserMapper mapper = new UserMapperImpl();

  @Test
  void toCurrentUserDtoUsesUserFieldsAndFamily() {
    var user = new User();
    user.setId(1L);
    user.setName("Anna");
    user.setEmail("anna@example.com");
    user.setFamilyId(5L);
    var family = new Family();
    family.setId(5L);

    assertThat(mapper.toCurrentUserDto(user, family))
      .isEqualTo(new CurrentUserDto(1L, "Anna", "anna@example.com", new FamilyDto(5L)));
  }

  @Test
  void toFamilyDtoMapsId() {
    var family = new Family();
    family.setId(2L);

    assertThat(mapper.toFamilyDto(family)).isEqualTo(new FamilyDto(2L));
  }

  @Test
  void toFamilyDtoReturnsNullForNull() {
    assertThat(mapper.toFamilyDto(null)).isNull();
  }
}
