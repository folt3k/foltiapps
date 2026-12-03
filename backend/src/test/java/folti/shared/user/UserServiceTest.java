package folti.shared.user;

import folti.shared.family.dto.FamilyDto;
import folti.shared.family.entity.Family;
import folti.shared.family.repository.FamilyRepository;
import folti.shared.user.dto.CurrentUserDto;
import folti.shared.user.entity.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {
  @Mock
  private CurrentUserProvider currentUserProvider;

  @Mock
  private FamilyRepository familyRepository;

  private UserService service;

  @BeforeEach
  void setUp() {
    service = new UserService(currentUserProvider, familyRepository, new UserMapperImpl());
  }

  private static User user() {
    var user = new User();
    user.setId(3L);
    user.setName("Jan Kowalski");
    user.setEmail("jan@example.com");
    user.setFamilyId(10L);
    return user;
  }

  private static Family family() {
    var family = new Family();
    family.setId(10L);
    return family;
  }

  @Test
  void findCurrentUserReturnsUserWithFamily() {
    when(currentUserProvider.currentUser()).thenReturn(user());
    when(familyRepository.findById(10L)).thenReturn(Optional.of(family()));

    var result = service.findCurrentUser();

    assertThat(result).isEqualTo(new CurrentUserDto(3L, "Jan Kowalski", "jan@example.com", new FamilyDto(10L)));
  }

  @Test
  void findCurrentUserThrowsWhenFamilyMissing() {
    when(currentUserProvider.currentUser()).thenReturn(user());
    when(familyRepository.findById(10L)).thenReturn(Optional.empty());

    assertThatThrownBy(() -> service.findCurrentUser())
      .isInstanceOfSatisfying(ResponseStatusException.class, e -> {
        assertThat(e.getStatusCode()).isEqualTo(HttpStatus.INTERNAL_SERVER_ERROR);
        assertThat(e.getReason()).isEqualTo("Brak rodziny użytkownika.");
      });
  }

  @Test
  void findCurrentUserPropagatesMissingUserError() {
    var error = new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Brak użytkownika w bazie.");
    when(currentUserProvider.currentUser()).thenThrow(error);

    assertThatThrownBy(() -> service.findCurrentUser()).isSameAs(error);
  }
}
