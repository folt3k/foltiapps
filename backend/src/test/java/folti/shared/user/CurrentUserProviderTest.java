package folti.shared.user;

import folti.shared.user.entity.User;
import folti.shared.user.repository.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verifyNoInteractions;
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

  @AfterEach
  void tearDown() {
    SecurityContextHolder.clearContext();
  }

  private static User user(Long id, Long familyId) {
    var user = new User();
    user.setId(id);
    user.setName("John");
    user.setEmail("john@example.com");
    user.setFamilyId(familyId);
    return user;
  }

  private static void authenticate(String subject, Map<String, Object> claims) {
    var builder = Jwt.withTokenValue("token").header("alg", "HS256").issuedAt(Instant.now()).expiresAt(Instant.now().plusSeconds(60));
    if (subject != null) {
      builder.subject(subject);
    }
    claims.forEach(builder::claim);
    var authentication = new JwtAuthenticationToken(builder.build(), List.of(new SimpleGrantedAuthority("ROLE_USER")));
    SecurityContextHolder.getContext().setAuthentication(authentication);
  }

  private static void assertUnauthorized(Runnable action) {
    assertThatThrownBy(action::run)
      .isInstanceOfSatisfying(ResponseStatusException.class, e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED));
  }

  @Test
  void currentUserIdReturnsSubjectOfJwt() {
    authenticate("7", Map.of("fid", 10L));

    assertThat(provider.currentUserId()).isEqualTo(7L);
  }

  @Test
  void currentFamilyIdReturnsFidClaim() {
    authenticate("7", Map.of("fid", 10L));

    assertThat(provider.currentFamilyId()).isEqualTo(10L);
    verifyNoInteractions(userRepository);
  }

  @Test
  void currentFamilyIdAcceptsIntegerClaim() {
    authenticate("7", Map.of("fid", 10));

    assertThat(provider.currentFamilyId()).isEqualTo(10L);
  }

  @Test
  void currentUserLoadsUserBySubject() {
    authenticate("7", Map.of("fid", 10L));
    var user = user(7L, 10L);
    when(userRepository.findById(7L)).thenReturn(Optional.of(user));

    assertThat(provider.currentUser()).isSameAs(user);
  }

  @Test
  void currentUserThrowsUnauthorizedWhenUserMissing() {
    authenticate("7", Map.of("fid", 10L));
    when(userRepository.findById(7L)).thenReturn(Optional.empty());

    assertUnauthorized(() -> provider.currentUser());
  }

  @Test
  void currentUserIdThrowsUnauthorizedWithoutAuthentication() {
    assertUnauthorized(() -> provider.currentUserId());
    assertUnauthorized(() -> provider.currentFamilyId());
    verifyNoInteractions(userRepository);
  }

  @Test
  void currentUserIdThrowsUnauthorizedForNonJwtAuthentication() {
    SecurityContextHolder.getContext().setAuthentication(new TestingAuthenticationToken("7", "pw", "ROLE_USER"));

    assertUnauthorized(() -> provider.currentUserId());
  }
}
