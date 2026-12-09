package folti.shared.auth;

import folti.config.auth.AuthProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;

@RequiredArgsConstructor
@Component
public class RefreshTokenCookieFactory {
  static final String SAME_SITE = "Strict";

  private final AuthProperties authProperties;
  private final Clock clock;

  public String cookieName() {
    return authProperties.refresh().cookieName();
  }

  public ResponseCookie create(IssuedRefreshToken token) {
    var maxAge = Duration.between(clock.instant(), token.expiresAt());
    return builder(token.value()).maxAge(maxAge.isNegative() ? Duration.ZERO : maxAge).build();
  }

  public ResponseCookie clear() {
    return builder("").maxAge(Duration.ZERO).build();
  }

  private ResponseCookie.ResponseCookieBuilder builder(String value) {
    var refresh = authProperties.refresh();
    return ResponseCookie
      .from(refresh.cookieName(), value)
      .httpOnly(true)
      .secure(refresh.cookieSecure())
      .sameSite(SAME_SITE)
      .path(refresh.cookiePath());
  }
}
