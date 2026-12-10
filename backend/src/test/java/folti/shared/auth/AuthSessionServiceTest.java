package folti.shared.auth;

import folti.shared.auth.google.GoogleIdentity;
import folti.shared.family.entity.Family;
import folti.shared.family.repository.FamilyRepository;
import folti.shared.user.entity.User;
import folti.shared.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthSessionServiceTest {
  private static final GoogleIdentity IDENTITY = new GoogleIdentity("google-sub", "john@example.com", true, "John Smith");
  private static final AccessToken ACCESS_TOKEN = new AccessToken("access", 900);
  private static final IssuedRefreshToken REFRESH_TOKEN = new IssuedRefreshToken("refresh", Instant.parse("2027-01-01T00:00:00Z"));

  @Mock
  private UserRepository userRepository;

  @Mock
  private FamilyRepository familyRepository;

  @Mock
  private AccessTokenService accessTokenService;

  @Mock
  private RefreshTokenService refreshTokenService;

  private AuthSessionService service(boolean registrationEnabled) {
    return new AuthSessionService(
      userRepository,
      familyRepository,
      accessTokenService,
      refreshTokenService,
      AuthTestProperties.create(registrationEnabled)
    );
  }

  private static User user(String googleSub) {
    var user = new User();
    user.setId(7L);
    user.setFamilyId(10L);
    user.setEmail("john@example.com");
    user.setName("John");
    user.setGoogleSub(googleSub);
    return user;
  }

  private void stubSessionIssuing() {
    when(refreshTokenService.create(any())).thenReturn(REFRESH_TOKEN);
    when(accessTokenService.createToken(any())).thenReturn(ACCESS_TOKEN);
  }

  @Test
  void establishReturnsSessionForUserWithMatchingSub() {
    var user = user("google-sub");
    when(userRepository.findByGoogleSub("google-sub")).thenReturn(Optional.of(user));
    stubSessionIssuing();

    var session = service(false).establish(IDENTITY);

    assertThat(session).isEqualTo(new AuthSession(ACCESS_TOKEN, REFRESH_TOKEN));
    verify(refreshTokenService).create(user);
    verify(accessTokenService).createToken(user);
    verify(userRepository, never()).save(any());
    verifyNoInteractions(familyRepository);
  }

  @Test
  void establishThrowsRegistrationDisabledAndSavesNothingWhenToggleOff() {
    when(userRepository.findByGoogleSub(anyString())).thenReturn(Optional.empty());

    assertThatThrownBy(() -> service(false).establish(IDENTITY)).isInstanceOfSatisfying(ResponseStatusException.class, (e) -> {
      assertThat(e.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
      assertThat(e.getReason()).isEqualTo(AuthSessionService.REGISTRATION_DISABLED_MESSAGE);
    });
    verify(userRepository, never()).save(any());
    verifyNoInteractions(familyRepository, refreshTokenService, accessTokenService);
  }

  @Test
  void establishRegistersNewFamilyAndUserWhenToggleOn() {
    var family = new Family();
    family.setId(42L);
    when(userRepository.findByGoogleSub(anyString())).thenReturn(Optional.empty());
    when(familyRepository.save(any())).thenReturn(family);
    when(userRepository.save(any())).thenAnswer((invocation) -> {
      User saved = invocation.getArgument(0);
      saved.setId(99L);
      return saved;
    });
    stubSessionIssuing();

    var session = service(true).establish(IDENTITY);

    var captor = ArgumentCaptor.forClass(User.class);
    verify(userRepository).save(captor.capture());
    var created = captor.getValue();
    assertThat(created.getFamilyId()).isEqualTo(42L);
    assertThat(created.getEmail()).isEqualTo("john@example.com");
    assertThat(created.getGoogleSub()).isEqualTo("google-sub");
    assertThat(created.getName()).isEqualTo("John Smith");
    verify(accessTokenService).createToken(created);
    assertThat(session.accessToken()).isEqualTo(ACCESS_TOKEN);
  }

  @Test
  void registrationUsesEmailAsNameWhenNameBlankAndTruncatesLongNames() {
    var family = new Family();
    family.setId(42L);
    when(userRepository.findByGoogleSub(anyString())).thenReturn(Optional.empty());
    when(familyRepository.save(any())).thenReturn(family);
    when(userRepository.save(any())).thenAnswer((invocation) -> invocation.getArgument(0));
    stubSessionIssuing();

    var service = service(true);
    service.establish(new GoogleIdentity("a", "a@example.com", true, " "));
    service.establish(new GoogleIdentity("b", "b@example.com", true, "x".repeat(300)));

    var captor = ArgumentCaptor.forClass(User.class);
    verify(userRepository, times(2)).save(captor.capture());
    assertThat(captor.getAllValues().get(0).getName()).isEqualTo("a@example.com");
    assertThat(captor.getAllValues().get(1).getName()).hasSize(AuthSessionService.MAX_NAME_LENGTH);
  }
}
