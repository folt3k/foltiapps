package folti.shared.auth;

import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;

class RefreshTokenCookieFactoryTest {
  private static final Instant NOW = Instant.parse("2026-12-08T10:00:00Z");

  private final RefreshTokenCookieFactory factory = new RefreshTokenCookieFactory(
    AuthTestProperties.create(false),
    Clock.fixed(NOW, ZoneOffset.UTC)
  );

  @Test
  void createBuildsHttpOnlyStrictCookieScopedToAuthPath() {
    var cookie = factory.create(new IssuedRefreshToken("token-value", NOW.plus(Duration.ofDays(30))));

    assertThat(cookie.getName()).isEqualTo("refresh_token");
    assertThat(cookie.getValue()).isEqualTo("token-value");
    assertThat(cookie.isHttpOnly()).isTrue();
    assertThat(cookie.isSecure()).isTrue();
    assertThat(cookie.getSameSite()).isEqualTo("Strict");
    assertThat(cookie.getPath()).isEqualTo("/api/auth");
    assertThat(cookie.getMaxAge()).isEqualTo(Duration.ofDays(30));
  }

  @Test
  void createUsesZeroMaxAgeForExpiredToken() {
    var cookie = factory.create(new IssuedRefreshToken("token-value", NOW.minusSeconds(5)));

    assertThat(cookie.getMaxAge()).isEqualTo(Duration.ZERO);
  }

  @Test
  void clearExpiresCookieWithSameAttributes() {
    var cookie = factory.clear();

    assertThat(cookie.getName()).isEqualTo("refresh_token");
    assertThat(cookie.getValue()).isEmpty();
    assertThat(cookie.getMaxAge()).isEqualTo(Duration.ZERO);
    assertThat(cookie.isHttpOnly()).isTrue();
    assertThat(cookie.getSameSite()).isEqualTo("Strict");
    assertThat(cookie.getPath()).isEqualTo("/api/auth");
  }

  @Test
  void cookieNameComesFromProperties() {
    assertThat(factory.cookieName()).isEqualTo("refresh_token");
  }
}
