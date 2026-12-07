package folti.shared.user;

import folti.shared.user.entity.User;
import folti.shared.user.repository.UserRepository;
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
class CurrentUserProviderTest {
  @Mock
  private UserRepository userRepository;

  private CurrentUserProvider provider;

  @BeforeEach
  void setUp() {
    provider = new CurrentUserProvider(userRepository);
  }

  private static User user(Long id, Long familyId) {
    var user = new User();
    user.setId(id);
    user.setName("John");
    user.setEmail("john@example.com");
    user.setFamilyId(familyId);
    return user;
  }

  @Test
  void currentUserReturnsFirstUserById() {
    var user = user(1L, 10L);
    when(userRepository.findFirstByOrderByCreatedAtAsc()).thenReturn(Optional.of(user));

    assertThat(provider.currentUser()).isSameAs(user);
  }

  @Test
  void currentFamilyIdReturnsFamilyOfCurrentUser() {
    when(userRepository.findFirstByOrderByCreatedAtAsc()).thenReturn(Optional.of(user(1L, 10L)));

    assertThat(provider.currentFamilyId()).isEqualTo(10L);
  }

  @Test
  void currentUserThrowsInternalServerErrorWhenNoUser() {
    when(userRepository.findFirstByOrderByCreatedAtAsc()).thenReturn(Optional.empty());

    assertThatThrownBy(() -> provider.currentUser())
      .isInstanceOfSatisfying(ResponseStatusException.class, e -> {
        assertThat(e.getStatusCode()).isEqualTo(HttpStatus.INTERNAL_SERVER_ERROR);
        assertThat(e.getReason()).isEqualTo("Brak użytkownika w bazie.");
      });
  }

  @Test
  void currentFamilyIdThrowsWhenNoUser() {
    when(userRepository.findFirstByOrderByCreatedAtAsc()).thenReturn(Optional.empty());

    assertThatThrownBy(() -> provider.currentFamilyId())
      .isInstanceOfSatisfying(ResponseStatusException.class, e ->
        assertThat(e.getStatusCode()).isEqualTo(HttpStatus.INTERNAL_SERVER_ERROR));
  }
}
