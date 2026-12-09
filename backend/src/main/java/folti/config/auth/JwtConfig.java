package folti.config.auth;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtAudienceValidator;
import org.springframework.security.oauth2.jwt.JwtClaimNames;
import org.springframework.security.oauth2.jwt.JwtClaimValidator;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtIssuerValidator;
import org.springframework.security.oauth2.jwt.JwtTypeValidator;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.util.List;
import java.util.Objects;

@Configuration
public class JwtConfig {
  public static final String ACCESS_TOKEN_TYPE = "at+jwt";
  public static final String FAMILY_ID_CLAIM = "fid";
  private static final String HMAC_ALGORITHM = "HmacSHA256";

  @Bean
  JwtEncoder jwtEncoder(AuthProperties authProperties) {
    return NimbusJwtEncoder.withSecretKey(secretKey(authProperties)).algorithm(MacAlgorithm.HS256).build();
  }

  @Bean
  JwtDecoder jwtDecoder(AuthProperties authProperties) {
    var decoder = NimbusJwtDecoder.withSecretKey(secretKey(authProperties)).macAlgorithm(MacAlgorithm.HS256).build();
    decoder.setJwtValidator(accessTokenValidator(authProperties));
    return decoder;
  }

  static OAuth2TokenValidator<Jwt> accessTokenValidator(AuthProperties authProperties) {
    return JwtValidators.createDefaultWithValidators(
      List.of(
        new JwtIssuerValidator(authProperties.jwt().issuer()),
        new JwtAudienceValidator(authProperties.jwt().audience()),
        new JwtTypeValidator(ACCESS_TOKEN_TYPE),
        new JwtClaimValidator<>(JwtClaimNames.EXP, Objects::nonNull),
        new JwtClaimValidator<>(JwtClaimNames.SUB, Objects::nonNull),
        new JwtClaimValidator<>(FAMILY_ID_CLAIM, Objects::nonNull)
      )
    );
  }

  private static SecretKey secretKey(AuthProperties authProperties) {
    return new SecretKeySpec(authProperties.jwt().secretBytes(), HMAC_ALGORITHM);
  }
}
