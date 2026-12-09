package folti.config.auth;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import java.time.Duration;
import java.util.Base64;

@Validated
@ConfigurationProperties("app.auth")
public record AuthProperties(
  @Valid @NotNull Google google,
  @Valid @NotNull Jwt jwt,
  @Valid @NotNull Refresh refresh,
  boolean registrationEnabled
) {
  public static final int MIN_SECRET_BYTES = 32;
  public static final String GOOGLE_CLIENT_ID_PATTERN = "^[\\w.-]+\\.apps\\.googleusercontent\\.com$";

  public record Google(@NotBlank @Pattern(regexp = GOOGLE_CLIENT_ID_PATTERN) String clientId) {}

  public record Jwt(
    @NotBlank String secret,
    @NotBlank String issuer,
    @NotBlank String audience,
    @NotNull Duration accessTokenTtl
  ) {
    public Jwt {
      if (secret != null && !secret.isBlank()) {
        decodeSecret(secret);
      }
    }

    public byte[] secretBytes() {
      return decodeSecret(secret);
    }

    private static byte[] decodeSecret(String value) {
      byte[] bytes;
      try {
        bytes = Base64.getDecoder().decode(value.trim());
      } catch (IllegalArgumentException e) {
        throw new IllegalArgumentException("app.auth.jwt.secret musi być poprawnym ciągiem Base64.");
      }
      if (bytes.length < MIN_SECRET_BYTES) {
        throw new IllegalArgumentException(
          "app.auth.jwt.secret musi mieć co najmniej " + MIN_SECRET_BYTES + " bajty po zdekodowaniu Base64."
        );
      }
      return bytes;
    }
  }

  public record Refresh(
    @NotNull Duration ttl,
    @NotNull Duration absoluteTtl,
    @NotBlank String cookieName,
    @NotBlank String cookiePath,
    boolean cookieSecure
  ) {}
}
