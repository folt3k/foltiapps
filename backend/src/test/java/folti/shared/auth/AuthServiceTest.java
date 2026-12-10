package folti.shared.auth;

import folti.shared.auth.google.GoogleIdTokenVerifier;
import folti.shared.auth.google.GoogleIdentity;
import folti.shared.user.entity.User;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {
  private static final String CREDENTIAL = "google-credential";
  private static final GoogleIdentity IDENTITY = new GoogleIdentity("google-sub", "john@example.com", true, "John Smith");
  private static final AccessToken ACCESS_TOKEN = new AccessToken("access", 900);
  private static final IssuedRefreshToken REFRESH_TOKEN = new IssuedRefreshToken("refresh", Instant.parse("2027-01-01T00:00:00Z"));
  private static final AuthSession SESSION = new AuthSession(ACCESS_TOKEN, REFRESH_TOKEN);

  @Mock
  private GoogleIdTokenVerifier googleIdTokenVerifier;

  @Mock
  private AuthSessionService authSessionService;

  @Mock
  private AccessTokenService accessTokenService;

  @Mock
  private RefreshTokenService refreshTokenService;

  private AuthService service() {
    return new AuthService(googleIdTokenVerifier, authSessionService, accessTokenService, refreshTokenService);
  }

  @Test
  void loginWithGoogleEstablishesSessionForVerifiedIdentity() {
    when(googleIdTokenVerifier.verify(CREDENTIAL)).thenReturn(IDENTITY);
    when(authSessionService.establish(IDENTITY)).thenReturn(SESSION);

    assertThat(service().loginWithGoogle(CREDENTIAL)).isEqualTo(SESSION);
  }

  @Test
  void loginWithGoogleDoesNotEstablishSessionWhenCredentialInvalid() {
    when(googleIdTokenVerifier.verify(CREDENTIAL)).thenThrow(new ResponseStatusException(HttpStatus.UNAUTHORIZED));

    assertThatThrownBy(() -> service().loginWithGoogle(CREDENTIAL)).isInstanceOf(ResponseStatusException.class);
    verifyNoInteractions(authSessionService);
  }

  @Test
  void refreshReturnsSessionForRotatedToken() {
    var user = new User();
    user.setId(7L);
    when(refreshTokenService.rotate("raw")).thenReturn(new RotationResult.Rotated(user, REFRESH_TOKEN));
    when(accessTokenService.createToken(user)).thenReturn(ACCESS_TOKEN);

    assertThat(service().refresh("raw")).contains(SESSION);
  }

  @Test
  void refreshReturnsEmptyForReusedToken() {
    when(refreshTokenService.rotate("raw")).thenReturn(new RotationResult.Reused());

    assertThat(service().refresh("raw")).isEmpty();
    verifyNoInteractions(accessTokenService);
  }

  @Test
  void refreshReturnsEmptyForInvalidToken() {
    when(refreshTokenService.rotate(null)).thenReturn(new RotationResult.Invalid());

    assertThat(service().refresh(null)).isEmpty();
    verifyNoInteractions(accessTokenService);
  }

  @Test
  void logoutRevokesRefreshToken() {
    service().logout("raw");

    verify(refreshTokenService).revoke("raw");
  }
}
