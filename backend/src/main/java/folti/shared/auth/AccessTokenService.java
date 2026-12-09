package folti.shared.auth;

import folti.config.auth.AuthProperties;
import folti.config.auth.JwtConfig;
import folti.shared.user.entity.User;
import lombok.RequiredArgsConstructor;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.util.List;
import java.util.UUID;

@RequiredArgsConstructor
@Service
public class AccessTokenService {
  private final JwtEncoder jwtEncoder;
  private final AuthProperties authProperties;
  private final Clock clock;

  public AccessToken createToken(User user) {
    var jwtProperties = authProperties.jwt();
    var now = clock.instant();
    var ttl = jwtProperties.accessTokenTtl();
    var header = JwsHeader.with(MacAlgorithm.HS256).type(JwtConfig.ACCESS_TOKEN_TYPE).build();
    var claims = JwtClaimsSet
      .builder()
      .issuer(jwtProperties.issuer())
      .audience(List.of(jwtProperties.audience()))
      .subject(user.getId().toString())
      .claim(JwtConfig.FAMILY_ID_CLAIM, user.getFamilyId())
      .issuedAt(now)
      .expiresAt(now.plus(ttl))
      .id(UUID.randomUUID().toString())
      .build();
    var token = jwtEncoder.encode(JwtEncoderParameters.from(header, claims));
    return new AccessToken(token.getTokenValue(), ttl.toSeconds());
  }
}
