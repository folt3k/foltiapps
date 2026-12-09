package folti.shared.auth;

import folti.config.auth.AuthProperties;

import java.time.Duration;
import java.util.Base64;

public final class AuthTestProperties {
  public static final String SECRET = Base64.getEncoder().encodeToString("0123456789abcdef".repeat(4).getBytes());
  public static final String ISSUER = "foltiapps";
  public static final String AUDIENCE = "foltiapps-api";

  private AuthTestProperties() {}

  public static AuthProperties create(boolean registrationEnabled) {
    return new AuthProperties(
      new AuthProperties.Google("client-id.apps.googleusercontent.com"),
      new AuthProperties.Jwt(SECRET, ISSUER, AUDIENCE, Duration.ofMinutes(15)),
      new AuthProperties.Refresh(Duration.ofDays(30), Duration.ofDays(90), "refresh_token", "/api/auth", true),
      registrationEnabled
    );
  }
}
