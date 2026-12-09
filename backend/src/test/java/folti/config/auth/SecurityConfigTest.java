package folti.config.auth;

import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.PlainJWT;
import folti.config.WebConfig;
import folti.shared.auth.AccessTokenService;
import folti.shared.auth.AuthTestProperties;
import folti.shared.user.entity.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.test.context.junit.jupiter.web.SpringJUnitWebConfig;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.json.JsonMapper;

import java.time.Clock;
import java.time.Instant;
import java.util.Date;
import java.util.List;

import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringJUnitWebConfig(
  classes = {
    WebConfig.class,
    SecurityConfig.class,
    JwtConfig.class,
    JsonAuthenticationEntryPoint.class,
    JsonAccessDeniedHandler.class,
    SecurityConfigTest.TestConfig.class,
    SecurityConfigTest.TestController.class,
  }
)
class SecurityConfigTest {
  @Configuration
  static class TestConfig {
    @Bean
    AuthProperties authProperties() {
      return AuthTestProperties.create(false);
    }

    @Bean
    CorsProperties corsProperties() {
      return new CorsProperties(List.of("http://localhost:4200"));
    }

    @Bean
    JsonMapper jsonMapper() {
      return JsonMapper.builder().build();
    }
  }

  @RestController
  static class TestController {
    @GetMapping("/api/me")
    String me() {
      return "me";
    }

    @PostMapping({ "/api/auth/google", "/api/auth/refresh", "/api/auth/logout" })
    String auth() {
      return "auth";
    }

    @GetMapping("/api/auth/refresh")
    String refreshGet() {
      return "get";
    }
  }

  @Autowired
  private WebApplicationContext context;

  @Autowired
  private JwtEncoder jwtEncoder;

  @Autowired
  private AuthProperties authProperties;

  private MockMvc mockMvc;

  @BeforeEach
  void setUp() {
    mockMvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
  }

  private String validToken() {
    var user = new User();
    user.setId(7L);
    user.setFamilyId(10L);
    return new AccessTokenService(jwtEncoder, authProperties, Clock.systemUTC()).createToken(user).value();
  }

  @Test
  void protectedEndpointWithoutTokenReturnsJsonUnauthorized() throws Exception {
    mockMvc
      .perform(get("/api/me"))
      .andExpect(status().isUnauthorized())
      .andExpect(header().string(HttpHeaders.WWW_AUTHENTICATE, "Bearer"))
      .andExpect(content().contentTypeCompatibleWith("application/json"))
      .andExpect(jsonPath("$.status").value(401))
      .andExpect(jsonPath("$.message").value(JsonAuthenticationEntryPoint.MESSAGE));
  }

  @Test
  void protectedEndpointWithValidTokenSucceeds() throws Exception {
    mockMvc
      .perform(get("/api/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + validToken()))
      .andExpect(status().isOk())
      .andExpect(content().string("me"));
  }

  @Test
  void protectedEndpointWithInvalidTokenReturnsJsonUnauthorized() throws Exception {
    mockMvc
      .perform(get("/api/me").header(HttpHeaders.AUTHORIZATION, "Bearer not-a-jwt"))
      .andExpect(status().isUnauthorized())
      .andExpect(jsonPath("$.status").value(401));
  }

  @Test
  void protectedEndpointRejectsUnsignedToken() throws Exception {
    var claims = new JWTClaimsSet.Builder()
      .issuer(AuthTestProperties.ISSUER)
      .audience(AuthTestProperties.AUDIENCE)
      .subject("7")
      .claim("fid", 10L)
      .expirationTime(Date.from(Instant.now().plusSeconds(300)))
      .build();
    var token = new PlainJWT(claims).serialize();

    mockMvc
      .perform(get("/api/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
      .andExpect(status().isUnauthorized());
  }

  @Test
  void authEndpointsArePublicForPost() throws Exception {
    mockMvc.perform(post("/api/auth/google")).andExpect(status().isOk());
    mockMvc.perform(post("/api/auth/refresh")).andExpect(status().isOk());
    mockMvc.perform(post("/api/auth/logout")).andExpect(status().isOk());
  }

  @Test
  void authEndpointsRequireAuthenticationForOtherMethods() throws Exception {
    mockMvc.perform(get("/api/auth/refresh")).andExpect(status().isUnauthorized());
  }

  @Test
  void corsPreflightAllowsConfiguredOriginWithCredentials() throws Exception {
    mockMvc
      .perform(
        options("/api/me")
          .header(HttpHeaders.ORIGIN, "http://localhost:4200")
          .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET")
          .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "authorization")
      )
      .andExpect(status().isOk())
      .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, "http://localhost:4200"))
      .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_CREDENTIALS, "true"));
  }

  @Test
  void corsPreflightRejectsForeignOrigin() throws Exception {
    mockMvc
      .perform(
        options("/api/me")
          .header(HttpHeaders.ORIGIN, "https://evil.example.com")
          .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET")
      )
      .andExpect(status().isForbidden());
  }
}
