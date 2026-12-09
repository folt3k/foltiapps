package folti.shared.auth;

import folti.shared.auth.google.GoogleIdTokenVerifier;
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
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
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
class AuthServiceTest {
  private static final String CREDENTIAL = "google-credential";
  private static final GoogleIdentity IDENTITY = new GoogleIdentity("google-sub", "john@example.com", true, "John Smith");
  private static final AccessToken ACCESS_TOKEN = new AccessToken("access", 900);
  private static final IssuedRefreshToken REFRESH_TOKEN = new IssuedRefreshToken("refresh", Instant.parse("2027-01-01T00:00:00Z"));

  @Mock
  private GoogleIdTokenVerifier googleIdTokenVerifier;

  @Mock
  private UserRepository userRepository;

  @Mock
  private FamilyRepository familyRepository;

  @Mock
  private AccessTokenService accessTokenService;

  @Mock
  private RefreshTokenService refreshTokenService;

  @Mock
  private PlatformTransactionManager transactionManager;

  private AuthService service(boolean registrationEnabled) {
    return new AuthService(
      googleIdTokenVerifier,
      userRepository,
      familyRepository,
      accessTokenService,
      refreshTokenService,
      AuthTestProperties.create(registrationEnabled),
      new TransactionTemplate(transactionManager)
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
    when(refreshTokenService.create(any(), any())).thenReturn(REFRESH_TOKEN);
    when(accessTokenService.createToken(any())).thenReturn(ACCESS_TOKEN);
  }

  @Test
  void loginWithGoogleReturnsSessionForUserWithMatchingSub() {
    var user = user("google-sub");
    when(googleIdTokenVerifier.verify(CREDENTIAL)).thenReturn(IDENTITY);
    when(userRepository.findByGoogleSub("google-sub")).thenReturn(Optional.of(user));
    stubSessionIssuing();

    var session = service(false).loginWithGoogle(CREDENTIAL, "Firefox");

    assertThat(session).isEqualTo(new AuthSession(ACCESS_TOKEN, REFRESH_TOKEN));
    verify(refreshTokenService).create(user, "Firefox");
    verify(accessTokenService).createToken(user);
    verify(userRepository, never()).save(any());
    verifyNoInteractions(familyRepository);
  }

  @Test
  void loginWithGoogleLinksExistingUserByVerifiedEmailWhenSubMissing() {
    var user = user(null);
    when(googleIdTokenVerifier.verify(CREDENTIAL)).thenReturn(IDENTITY);
    when(userRepository.findByGoogleSub("google-sub")).thenReturn(Optional.empty());
    when(userRepository.findByEmailIgnoreCase("john@example.com")).thenReturn(Optional.of(user));
    when(userRepository.save(user)).thenReturn(user);
    stubSessionIssuing();

    service(false).loginWithGoogle(CREDENTIAL, null);

    assertThat(user.getGoogleSub()).isEqualTo("google-sub");
    verify(userRepository).save(user);
    verify(accessTokenService).createToken(user);
    verifyNoInteractions(familyRepository);
  }

  @Test
  void loginWithGoogleRejectsEmailLinkedToOtherGoogleAccount() {
    var user = user("other-sub");
    when(googleIdTokenVerifier.verify(CREDENTIAL)).thenReturn(IDENTITY);
    when(userRepository.findByGoogleSub("google-sub")).thenReturn(Optional.empty());
    when(userRepository.findByEmailIgnoreCase("john@example.com")).thenReturn(Optional.of(user));

    assertThatThrownBy(() -> service(true).loginWithGoogle(CREDENTIAL, null))
      .isInstanceOfSatisfying(ResponseStatusException.class, e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.CONFLICT));
    assertThat(user.getGoogleSub()).isEqualTo("other-sub");
    verify(userRepository, never()).save(any());
    verifyNoInteractions(familyRepository, refreshTokenService, accessTokenService);
  }

  @Test
  void loginWithGoogleThrowsRegistrationDisabledAndSavesNothingWhenToggleOff() {
    when(googleIdTokenVerifier.verify(CREDENTIAL)).thenReturn(IDENTITY);
    when(userRepository.findByGoogleSub(anyString())).thenReturn(Optional.empty());
    when(userRepository.findByEmailIgnoreCase(anyString())).thenReturn(Optional.empty());

    assertThatThrownBy(() -> service(false).loginWithGoogle(CREDENTIAL, null)).isInstanceOfSatisfying(ResponseStatusException.class, (e) -> {
      assertThat(e.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
      assertThat(e.getReason()).isEqualTo(AuthService.REGISTRATION_DISABLED_MESSAGE);
    });
    verify(userRepository, never()).save(any());
    verifyNoInteractions(familyRepository, refreshTokenService, accessTokenService);
  }

  @Test
  void loginWithGoogleRegistersNewFamilyAndUserWhenToggleOn() {
    var family = new Family();
    family.setId(42L);
    when(googleIdTokenVerifier.verify(CREDENTIAL)).thenReturn(IDENTITY);
    when(userRepository.findByGoogleSub(anyString())).thenReturn(Optional.empty());
    when(userRepository.findByEmailIgnoreCase(anyString())).thenReturn(Optional.empty());
    when(familyRepository.save(any())).thenReturn(family);
    when(userRepository.save(any())).thenAnswer((invocation) -> {
      User saved = invocation.getArgument(0);
      saved.setId(99L);
      return saved;
    });
    stubSessionIssuing();

    var session = service(true).loginWithGoogle(CREDENTIAL, null);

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
    when(googleIdTokenVerifier.verify(anyString())).thenReturn(
      new GoogleIdentity("a", "a@example.com", true, " "),
      new GoogleIdentity("b", "b@example.com", true, "x".repeat(300))
    );
    when(userRepository.findByGoogleSub(anyString())).thenReturn(Optional.empty());
    when(userRepository.findByEmailIgnoreCase(anyString())).thenReturn(Optional.empty());
    when(familyRepository.save(any())).thenReturn(family);
    when(userRepository.save(any())).thenAnswer((invocation) -> invocation.getArgument(0));
    stubSessionIssuing();

    var service = service(true);
    service.loginWithGoogle(CREDENTIAL, null);
    service.loginWithGoogle(CREDENTIAL, null);

    var captor = ArgumentCaptor.forClass(User.class);
    verify(userRepository, times(2)).save(captor.capture());
    assertThat(captor.getAllValues().get(0).getName()).isEqualTo("a@example.com");
    assertThat(captor.getAllValues().get(1).getName()).hasSize(255);
  }

  @Test
  void loginWithGoogleDoesNotTouchDatabaseWhenCredentialInvalid() {
    when(googleIdTokenVerifier.verify(CREDENTIAL)).thenThrow(new ResponseStatusException(HttpStatus.UNAUTHORIZED));

    assertThatThrownBy(() -> service(true).loginWithGoogle(CREDENTIAL, null)).isInstanceOf(ResponseStatusException.class);
    verifyNoInteractions(userRepository, familyRepository, refreshTokenService, accessTokenService, transactionManager);
  }

  @Test
  void loginWithGoogleRetriesOnceAfterDataIntegrityViolation() {
    var user = user("google-sub");
    when(googleIdTokenVerifier.verify(CREDENTIAL)).thenReturn(IDENTITY);
    when(userRepository.findByGoogleSub("google-sub"))
      .thenThrow(new DataIntegrityViolationException("duplicate"))
      .thenReturn(Optional.of(user));
    stubSessionIssuing();

    var session = service(true).loginWithGoogle(CREDENTIAL, "Firefox");

    assertThat(session).isEqualTo(new AuthSession(ACCESS_TOKEN, REFRESH_TOKEN));
    verify(googleIdTokenVerifier, times(1)).verify(CREDENTIAL);
    verify(userRepository, times(2)).findByGoogleSub("google-sub");
    verify(refreshTokenService, times(1)).create(user, "Firefox");
    verify(transactionManager, times(1)).rollback(any());
    verify(transactionManager, times(1)).commit(any());
  }

  @Test
  void loginWithGoogleRetriesWhenRegistrationRacesAndLinksConcurrentlyCreatedUser() {
    var family = new Family();
    family.setId(42L);
    var concurrentlyCreated = user("google-sub");
    when(googleIdTokenVerifier.verify(CREDENTIAL)).thenReturn(IDENTITY);
    when(userRepository.findByGoogleSub("google-sub")).thenReturn(Optional.empty(), Optional.of(concurrentlyCreated));
    when(userRepository.findByEmailIgnoreCase("john@example.com")).thenReturn(Optional.empty());
    when(familyRepository.save(any())).thenReturn(family);
    when(userRepository.save(any())).thenThrow(new DataIntegrityViolationException("duplicate google_sub"));
    stubSessionIssuing();

    var session = service(true).loginWithGoogle(CREDENTIAL, null);

    assertThat(session.accessToken()).isEqualTo(ACCESS_TOKEN);
    verify(accessTokenService).createToken(concurrentlyCreated);
    verify(refreshTokenService, times(1)).create(concurrentlyCreated, null);
  }

  @Test
  void loginWithGoogleThrowsConflictWhenRetryAlsoFailsWithDataIntegrityViolation() {
    when(googleIdTokenVerifier.verify(CREDENTIAL)).thenReturn(IDENTITY);
    when(userRepository.findByGoogleSub("google-sub")).thenThrow(new DataIntegrityViolationException("duplicate"));

    assertThatThrownBy(() -> service(true).loginWithGoogle(CREDENTIAL, null)).isInstanceOfSatisfying(ResponseStatusException.class, (e) -> {
      assertThat(e.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
      assertThat(e.getReason()).isEqualTo("Logowanie jest już w toku. Spróbuj ponownie.");
    });
    verify(userRepository, times(2)).findByGoogleSub("google-sub");
    verify(transactionManager, times(2)).rollback(any());
    verify(transactionManager, never()).commit(any());
    verifyNoInteractions(refreshTokenService, accessTokenService);
  }

  @Test
  void loginWithGoogleDoesNotRetryOnOtherExceptions() {
    when(googleIdTokenVerifier.verify(CREDENTIAL)).thenReturn(IDENTITY);
    when(userRepository.findByGoogleSub("google-sub")).thenReturn(Optional.empty());
    when(userRepository.findByEmailIgnoreCase("john@example.com")).thenReturn(Optional.empty());

    assertThatThrownBy(() -> service(false).loginWithGoogle(CREDENTIAL, null)).isInstanceOfSatisfying(ResponseStatusException.class, (e) -> {
      assertThat(e.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
      assertThat(e.getReason()).isEqualTo(AuthService.REGISTRATION_DISABLED_MESSAGE);
    });
    verify(userRepository, times(1)).findByGoogleSub("google-sub");
  }

  @Test
  void refreshReturnsSessionForRotatedToken() {
    var user = user("sub");
    when(refreshTokenService.rotate("raw")).thenReturn(new RotationResult.Rotated(user, REFRESH_TOKEN));
    when(accessTokenService.createToken(user)).thenReturn(ACCESS_TOKEN);

    assertThat(service(false).refresh("raw")).contains(new AuthSession(ACCESS_TOKEN, REFRESH_TOKEN));
  }

  @Test
  void refreshReturnsEmptyForReusedToken() {
    when(refreshTokenService.rotate("raw")).thenReturn(new RotationResult.Reused());

    assertThat(service(false).refresh("raw")).isEmpty();
    verifyNoInteractions(accessTokenService);
  }

  @Test
  void refreshReturnsEmptyForInvalidToken() {
    when(refreshTokenService.rotate(null)).thenReturn(new RotationResult.Invalid());

    assertThat(service(false).refresh(null)).isEmpty();
    verifyNoInteractions(accessTokenService);
  }

  @Test
  void logoutRevokesRefreshToken() {
    service(false).logout("raw");

    verify(refreshTokenService).revoke("raw");
  }
}
