package folti.config.auth;

import com.nimbusds.jose.JOSEObjectType;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.MACSigner;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jose.jwk.gen.RSAKeyGenerator;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.PlainJWT;
import com.nimbusds.jwt.SignedJWT;
import folti.shared.auth.AccessTokenService;
import folti.shared.auth.AuthTestProperties;
import folti.shared.user.entity.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Base64;
import java.util.Date;
import java.util.List;
import java.util.function.Consumer;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JwtConfigTest {
  private final AuthProperties properties = AuthTestProperties.create(false);
  private final JwtConfig config = new JwtConfig();
  private final byte[] secret = Base64.getDecoder().decode(AuthTestProperties.SECRET);
  private JwtDecoder decoder;

  @BeforeEach
  void setUp() {
    decoder = config.jwtDecoder(properties);
  }

  private static User user() {
    var user = new User();
    user.setId(7L);
    user.setFamilyId(10L);
    return user;
  }

  private static JWTClaimsSet.Builder validClaims() {
    var now = Instant.now();
    return new JWTClaimsSet.Builder()
      .issuer(AuthTestProperties.ISSUER)
      .audience(AuthTestProperties.AUDIENCE)
      .subject("7")
      .claim("fid", 10L)
      .issueTime(Date.from(now))
      .expirationTime(Date.from(now.plusSeconds(300)));
  }

  private String sign(JWSAlgorithm algorithm, JOSEObjectType type, byte[] key, Consumer<JWTClaimsSet.Builder> customizer)
    throws Exception {
    var claims = validClaims();
    customizer.accept(claims);
    var header = new JWSHeader.Builder(algorithm).type(type).build();
    var jwt = new SignedJWT(header, claims.build());
    jwt.sign(new MACSigner(key));
    return jwt.serialize();
  }

  private String signValid(Consumer<JWTClaimsSet.Builder> customizer) throws Exception {
    return sign(JWSAlgorithm.HS256, new JOSEObjectType("at+jwt"), secret, customizer);
  }

  @Test
  void accessTokenServiceIssuesTokenAcceptedByDecoder() {
    var service = new AccessTokenService(config.jwtEncoder(properties), properties, Clock.systemUTC());

    var token = service.createToken(user());
    var jwt = decoder.decode(token.value());

    assertThat(token.expiresIn()).isEqualTo(900);
    assertThat(jwt.getSubject()).isEqualTo("7");
    assertThat(jwt.<Object>getClaim("fid")).isEqualTo(10L);
    assertThat(jwt.getClaimAsString("iss")).isEqualTo(AuthTestProperties.ISSUER);
    assertThat(jwt.getAudience()).containsExactly(AuthTestProperties.AUDIENCE);
    assertThat(jwt.getHeaders()).containsEntry("alg", "HS256").containsEntry("typ", "at+jwt");
    assertThat(Duration.between(jwt.getIssuedAt(), jwt.getExpiresAt())).isEqualTo(Duration.ofMinutes(15));
    assertThat(jwt.getId()).isNotBlank();
  }

  @Test
  void accessTokenServiceUsesClockForTimestamps() throws Exception {
    var now = Instant.parse("2020-01-01T10:00:00Z");
    var service = new AccessTokenService(config.jwtEncoder(properties), properties, Clock.fixed(now, ZoneOffset.UTC));

    var token = service.createToken(user());
    var claims = SignedJWT.parse(token.value()).getJWTClaimsSet();

    assertThat(claims.getIssueTime().toInstant()).isEqualTo(now);
    assertThat(claims.getExpirationTime().toInstant()).isEqualTo(now.plus(Duration.ofMinutes(15)));
    assertThatThrownBy(() -> decoder.decode(token.value())).isInstanceOf(JwtException.class);
  }

  @Test
  void decoderAcceptsValidToken() throws Exception {
    assertThat(decoder.decode(signValid((claims) -> {})).getSubject()).isEqualTo("7");
  }

  @Test
  void decoderRejectsUnsignedToken() {
    var token = new PlainJWT(validClaims().build()).serialize();

    assertThatThrownBy(() -> decoder.decode(token)).isInstanceOf(JwtException.class);
  }

  @Test
  void decoderRejectsHs512Token() throws Exception {
    var token = sign(JWSAlgorithm.HS512, new JOSEObjectType("at+jwt"), secret, (claims) -> {});

    assertThatThrownBy(() -> decoder.decode(token)).isInstanceOf(JwtException.class);
  }

  @Test
  void decoderRejectsRs256Token() throws Exception {
    var rsaKey = new RSAKeyGenerator(2048).generate();
    var jwt = new SignedJWT(
      new JWSHeader.Builder(JWSAlgorithm.RS256).type(new JOSEObjectType("at+jwt")).build(),
      validClaims().build()
    );
    jwt.sign(new RSASSASigner(rsaKey));

    assertThatThrownBy(() -> decoder.decode(jwt.serialize())).isInstanceOf(JwtException.class);
  }

  @Test
  void decoderRejectsTokenSignedWithOtherSecret() throws Exception {
    var token = sign(JWSAlgorithm.HS256, new JOSEObjectType("at+jwt"), "x".repeat(64).getBytes(), (claims) -> {});

    assertThatThrownBy(() -> decoder.decode(token)).isInstanceOf(JwtException.class);
  }

  @Test
  void decoderRejectsWrongIssuer() throws Exception {
    var token = signValid((claims) -> claims.issuer("evil"));

    assertThatThrownBy(() -> decoder.decode(token)).isInstanceOf(JwtException.class);
  }

  @Test
  void decoderRejectsWrongAudience() throws Exception {
    var token = signValid((claims) -> claims.audience(List.of("other-api")));

    assertThatThrownBy(() -> decoder.decode(token)).isInstanceOf(JwtException.class);
  }

  @Test
  void decoderRejectsWrongType() throws Exception {
    var token = sign(JWSAlgorithm.HS256, JOSEObjectType.JWT, secret, (claims) -> {});

    assertThatThrownBy(() -> decoder.decode(token)).isInstanceOf(JwtException.class);
  }

  @Test
  void decoderRejectsMissingType() throws Exception {
    var token = sign(JWSAlgorithm.HS256, null, secret, (claims) -> {});

    assertThatThrownBy(() -> decoder.decode(token)).isInstanceOf(JwtException.class);
  }

  @Test
  void decoderRejectsExpiredToken() throws Exception {
    var token = signValid((claims) ->
      claims
        .issueTime(Date.from(Instant.now().minusSeconds(3600)))
        .expirationTime(Date.from(Instant.now().minusSeconds(600)))
    );

    assertThatThrownBy(() -> decoder.decode(token)).isInstanceOf(JwtException.class);
  }

  @Test
  void decoderRejectsMissingExpiration() throws Exception {
    var token = signValid((claims) -> claims.expirationTime(null));

    assertThatThrownBy(() -> decoder.decode(token)).isInstanceOf(JwtException.class);
  }

  @Test
  void decoderRejectsMissingSubject() throws Exception {
    var token = signValid((claims) -> claims.subject(null));

    assertThatThrownBy(() -> decoder.decode(token)).isInstanceOf(JwtException.class);
  }

  @Test
  void decoderRejectsMissingFamilyId() throws Exception {
    var token = signValid((claims) -> claims.claim("fid", null));

    assertThatThrownBy(() -> decoder.decode(token)).isInstanceOf(JwtException.class);
  }

  @Test
  void jwtPropertiesRejectShortSecret() {
    var shortSecret = Base64.getEncoder().encodeToString(new byte[16]);

    assertThatThrownBy(() -> new AuthProperties.Jwt(shortSecret, "iss", "aud", Duration.ofMinutes(15)))
      .isInstanceOf(IllegalArgumentException.class);
  }

  @Test
  void jwtPropertiesRejectNonBase64Secret() {
    assertThatThrownBy(() -> new AuthProperties.Jwt("not base64 !!!", "iss", "aud", Duration.ofMinutes(15)))
      .isInstanceOf(IllegalArgumentException.class);
  }
}
