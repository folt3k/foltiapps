package folti.shared.auth.google;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.time.Instant;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class GoogleIdTokenVerifierTest {
  private static final String CLIENT_ID = "client-id.apps.googleusercontent.com";

  private final JwtDecoder decoder = mock(JwtDecoder.class);
  private final GoogleIdTokenVerifier verifier = new GoogleIdTokenVerifier(decoder);

  private static Jwt jwt(Map<String, Object> claims) {
    var builder = Jwt.withTokenValue("token").header("alg", "RS256");
    claims.forEach(builder::claim);
    return builder.build();
  }

  private static Jwt validatedJwt(Map<String, Object> overrides) {
    var now = Instant.now();
    var builder = Jwt
      .withTokenValue("token")
      .header("alg", "RS256")
      .issuer("https://accounts.google.com")
      .audience(List.of(CLIENT_ID))
      .subject("sub")
      .issuedAt(now)
      .expiresAt(now.plusSeconds(300));
    overrides.forEach(builder::claim);
    return builder.build();
  }

  private static void assertStatus(Runnable action, HttpStatus status) {
    assertThatThrownBy(action::run)
      .isInstanceOfSatisfying(ResponseStatusException.class, e -> assertThat(e.getStatusCode()).isEqualTo(status));
  }

  @Test
  void verifyReturnsNormalizedIdentity() {
    when(decoder.decode("cred")).thenReturn(
      jwt(Map.of("sub", "123", "email", " John@Example.COM ", "email_verified", true, "name", " John "))
    );

    assertThat(verifier.verify("cred")).isEqualTo(new GoogleIdentity("123", "john@example.com", true, "John"));
  }

  @Test
  void verifyRejectsUnverifiedEmail() {
    when(decoder.decode("cred")).thenReturn(jwt(Map.of("sub", "123", "email", "john@example.com", "email_verified", false)));

    assertStatus(() -> verifier.verify("cred"), HttpStatus.UNAUTHORIZED);
  }

  @Test
  void verifyRejectsMissingEmailVerifiedClaim() {
    when(decoder.decode("cred")).thenReturn(jwt(Map.of("sub", "123", "email", "john@example.com")));

    assertStatus(() -> verifier.verify("cred"), HttpStatus.UNAUTHORIZED);
  }

  @Test
  void verifyRejectsMissingEmail() {
    when(decoder.decode("cred")).thenReturn(jwt(Map.of("sub", "123", "email_verified", true)));

    assertStatus(() -> verifier.verify("cred"), HttpStatus.UNAUTHORIZED);
  }

  @ParameterizedTest
  @NullAndEmptySource
  void verifyRejectsBlankCredentialWithoutDecoding(String credential) {
    assertStatus(() -> verifier.verify(credential), HttpStatus.UNAUTHORIZED);
    verifyNoInteractions(decoder);
  }

  @Test
  void verifyMapsBadJwtToUnauthorized() {
    when(decoder.decode("cred")).thenThrow(new BadJwtException("bad"));

    assertStatus(() -> verifier.verify("cred"), HttpStatus.UNAUTHORIZED);
  }

  @Test
  void verifyMapsOtherJwtErrorsToServiceUnavailable() {
    when(decoder.decode("cred")).thenThrow(new JwtException("jwks down"));

    assertStatus(() -> verifier.verify("cred"), HttpStatus.SERVICE_UNAVAILABLE);
  }

  @Test
  void validatorAcceptsGoogleIssuersAndClientAudience() {
    var validator = GoogleIdTokenVerifier.createValidator(CLIENT_ID);

    assertThat(validator.validate(validatedJwt(Map.of())).hasErrors()).isFalse();
    assertThat(validator.validate(validatedJwt(Map.of("iss", "accounts.google.com"))).hasErrors()).isFalse();
  }

  @Test
  void validatorRejectsForeignIssuer() {
    var validator = GoogleIdTokenVerifier.createValidator(CLIENT_ID);

    assertThat(validator.validate(validatedJwt(Map.of("iss", URI.create("https://evil.example.com")))).hasErrors()).isTrue();
  }

  @Test
  void validatorRejectsForeignAudience() {
    var validator = GoogleIdTokenVerifier.createValidator(CLIENT_ID);

    assertThat(validator.validate(validatedJwt(Map.of("aud", List.of("other-client")))).hasErrors()).isTrue();
  }

  @Test
  void validatorRejectsExpiredToken() {
    var validator = GoogleIdTokenVerifier.createValidator(CLIENT_ID);
    var expired = validatedJwt(Map.of("iat", Instant.now().minusSeconds(3600), "exp", Instant.now().minusSeconds(600)));

    assertThat(validator.validate(expired).hasErrors()).isTrue();
  }
}
