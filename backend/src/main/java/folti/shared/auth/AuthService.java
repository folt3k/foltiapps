package folti.shared.auth;

import folti.shared.auth.google.GoogleIdTokenVerifier;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.Optional;

@RequiredArgsConstructor
@Service
public class AuthService {
  private final GoogleIdTokenVerifier googleIdTokenVerifier;
  private final AuthSessionService authSessionService;
  private final AccessTokenService accessTokenService;
  private final RefreshTokenService refreshTokenService;

  public AuthSession loginWithGoogle(String credential) {
    var identity = googleIdTokenVerifier.verify(credential);
    return authSessionService.establish(identity);
  }

  public Optional<AuthSession> refresh(String rawRefreshToken) {
    return switch (refreshTokenService.rotate(rawRefreshToken)) {
      case RotationResult.Rotated rotated -> Optional.of(
        new AuthSession(accessTokenService.createToken(rotated.user()), rotated.refreshToken())
      );
      case RotationResult.Reused _, RotationResult.Invalid _ -> Optional.empty();
    };
  }

  public void logout(String rawRefreshToken) {
    refreshTokenService.revoke(rawRefreshToken);
  }
}
