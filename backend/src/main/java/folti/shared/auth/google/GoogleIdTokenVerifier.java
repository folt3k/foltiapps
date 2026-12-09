package folti.shared.auth.google;

import folti.config.auth.AuthProperties;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtAudienceValidator;
import org.springframework.security.oauth2.jwt.JwtClaimNames;
import org.springframework.security.oauth2.jwt.JwtClaimValidator;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.JwtTimestampValidator;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;

@Slf4j
@Component
public class GoogleIdTokenVerifier {
  static final String JWK_SET_URI = "https://www.googleapis.com/oauth2/v3/certs";
  static final Set<String> ISSUERS = Set.of("accounts.google.com", "https://accounts.google.com");
  static final Duration CLOCK_SKEW = Duration.ofSeconds(60);
  static final Duration HTTP_TIMEOUT = Duration.ofSeconds(5);
  static final String INVALID_TOKEN_MESSAGE = "Nieprawidłowy token Google.";
  static final String UNAVAILABLE_MESSAGE = "Logowanie przez Google jest chwilowo niedostępne.";

  private final JwtDecoder decoder;

  @Autowired
  public GoogleIdTokenVerifier(AuthProperties authProperties) {
    this(createDecoder(authProperties.google().clientId()));
  }

  GoogleIdTokenVerifier(JwtDecoder decoder) {
    this.decoder = decoder;
  }

  public GoogleIdentity verify(String credential) {
    if (credential == null || credential.isBlank()) {
      throw invalidToken();
    }
    Jwt jwt;
    try {
      jwt = decoder.decode(credential);
    } catch (BadJwtException e) {
      throw invalidToken();
    } catch (JwtException e) {
      log.warn("Nie udało się zweryfikować tokenu Google: {}", e.getClass().getSimpleName());
      throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, UNAVAILABLE_MESSAGE);
    }
    var sub = jwt.getSubject();
    var email = jwt.getClaimAsString("email");
    var emailVerified = Boolean.TRUE.equals(jwt.getClaimAsBoolean("email_verified"));
    if (sub == null || sub.isBlank() || email == null || email.isBlank() || !emailVerified) {
      throw invalidToken();
    }
    var name = jwt.getClaimAsString("name");
    return new GoogleIdentity(sub, email.trim().toLowerCase(Locale.ROOT), true, name == null ? null : name.trim());
  }

  static OAuth2TokenValidator<Jwt> createValidator(String clientId) {
    return JwtValidators.createDefaultWithValidators(
      List.of(
        new JwtTimestampValidator(CLOCK_SKEW),
        new JwtClaimValidator<>(JwtClaimNames.ISS, (Object iss) -> iss != null && ISSUERS.contains(iss.toString())),
        new JwtAudienceValidator(clientId),
        new JwtClaimValidator<>(JwtClaimNames.EXP, Objects::nonNull),
        new JwtClaimValidator<>(JwtClaimNames.SUB, Objects::nonNull)
      )
    );
  }

  private static JwtDecoder createDecoder(String clientId) {
    var requestFactory = new SimpleClientHttpRequestFactory();
    requestFactory.setConnectTimeout(HTTP_TIMEOUT);
    requestFactory.setReadTimeout(HTTP_TIMEOUT);
    var decoder = NimbusJwtDecoder
      .withJwkSetUri(JWK_SET_URI)
      .jwsAlgorithm(SignatureAlgorithm.RS256)
      .restOperations(new RestTemplate(requestFactory))
      .build();
    decoder.setJwtValidator(createValidator(clientId));
    return decoder;
  }

  private static ResponseStatusException invalidToken() {
    return new ResponseStatusException(HttpStatus.UNAUTHORIZED, INVALID_TOKEN_MESSAGE);
  }
}
