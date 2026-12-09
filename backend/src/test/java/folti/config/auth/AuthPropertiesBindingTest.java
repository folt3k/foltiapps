package folti.config.auth;

import folti.shared.auth.AuthTestProperties;
import org.junit.jupiter.api.Test;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.context.properties.bind.validation.BindValidationException;
import org.springframework.boot.test.context.assertj.AssertableApplicationContext;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.context.annotation.Configuration;

import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class AuthPropertiesBindingTest {
  private static final String VALID_CLIENT_ID = "123-abc.apps.googleusercontent.com";

  @Configuration(proxyBeanMethods = false)
  @EnableConfigurationProperties({ AuthProperties.class, CorsProperties.class })
  static class PropertiesConfig {}

  private final ApplicationContextRunner runner = new ApplicationContextRunner().withUserConfiguration(PropertiesConfig.class);

  private static String[] properties(String clientId, String corsOrigin) {
    var values = new ArrayList<>(
      List.of(
        "app.auth.jwt.secret=" + AuthTestProperties.SECRET,
        "app.auth.jwt.issuer=foltiapps",
        "app.auth.jwt.audience=foltiapps-api",
        "app.auth.jwt.access-token-ttl=15m",
        "app.auth.refresh.ttl=30d",
        "app.auth.refresh.absolute-ttl=90d",
        "app.auth.refresh.cookie-name=refresh_token",
        "app.auth.refresh.cookie-path=/api/auth",
        "app.auth.refresh.cookie-secure=true",
        "app.auth.registration-enabled=false"
      )
    );
    values.add("app.auth.google.client-id=" + clientId);
    values.add("app.cors.allowed-origins=" + corsOrigin);
    return values.toArray(String[]::new);
  }

  private static void assertValidationFailure(AssertableApplicationContext context) {
    assertThat(context).hasFailed();
    assertThat(context.getStartupFailure()).hasRootCauseInstanceOf(BindValidationException.class);
    assertThat(context.getStartupFailure().getCause().getCause().getMessage()).contains("Pattern");
  }

  @Test
  void bindsValidConfiguration() {
    runner
      .withPropertyValues(properties(VALID_CLIENT_ID, "https://apps.example.com"))
      .run((context) -> {
        assertThat(context).hasNotFailed();
        assertThat(context.getBean(AuthProperties.class).google().clientId()).isEqualTo(VALID_CLIENT_ID);
        assertThat(context.getBean(CorsProperties.class).allowedOrigins()).containsExactly("https://apps.example.com");
      });
  }

  @Test
  void failsWhenGoogleClientIdPlaceholderUnresolved() {
    runner
      .withPropertyValues(properties("${GOOGLE_CLIENT_ID}", "https://apps.example.com"))
      .run(AuthPropertiesBindingTest::assertValidationFailure);
  }

  @Test
  void failsWhenGoogleClientIdHasWrongDomain() {
    runner
      .withPropertyValues(properties("123-abc.example.com", "https://apps.example.com"))
      .run(AuthPropertiesBindingTest::assertValidationFailure);
  }



  @Test
  void failsWhenCorsAllowedOriginIsWildcard() {
    runner
      .withPropertyValues(properties(VALID_CLIENT_ID, "*"))
      .run(AuthPropertiesBindingTest::assertValidationFailure);
  }

  @Test
  void failsWhenCorsAllowedOriginPlaceholderUnresolved() {
    runner
      .withPropertyValues(properties(VALID_CLIENT_ID, "${APP_ORIGIN}"))
      .run(AuthPropertiesBindingTest::assertValidationFailure);
  }

  @Test
  void failsWhenCorsAllowedOriginHasPathOrWildcardHost() {
    runner
      .withPropertyValues(properties(VALID_CLIENT_ID, "https://apps.example.com/app"))
      .run(AuthPropertiesBindingTest::assertValidationFailure);
    runner
      .withPropertyValues(properties(VALID_CLIENT_ID, "https://*.example.com"))
      .run(AuthPropertiesBindingTest::assertValidationFailure);
  }
}
