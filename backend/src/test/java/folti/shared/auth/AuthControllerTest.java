package folti.shared.auth;

import folti.shared.error.ApiExceptionHandler;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.server.ResponseStatusException;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;

import static org.hamcrest.Matchers.allOf;
import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AuthControllerTest {
  private static final Instant NOW = Instant.parse("2026-12-08T10:00:00Z");
  private static final AuthSession SESSION = new AuthSession(
    new AccessToken("access-jwt", 900),
    new IssuedRefreshToken("new-refresh", NOW.plus(Duration.ofDays(30)))
  );

  private AuthService authService;
  private MockMvc mockMvc;

  @BeforeEach
  void setUp() {
    authService = mock(AuthService.class);
    var properties = AuthTestProperties.create(false);
    var controller = new AuthController(
      authService,
      new RefreshTokenCookieFactory(properties, Clock.fixed(NOW, ZoneOffset.UTC))
    );
    mockMvc = MockMvcBuilders.standaloneSetup(controller).setControllerAdvice(new ApiExceptionHandler()).build();
  }

  @Test
  void loginWithGoogleReturnsAccessTokenAndSetsRefreshCookie() throws Exception {
    when(authService.loginWithGoogle("cred", "Firefox")).thenReturn(SESSION);

    mockMvc
      .perform(
        post("/api/auth/google")
          .header(HttpHeaders.USER_AGENT, "Firefox")
          .contentType(MediaType.APPLICATION_JSON)
          .content("{\"credential\":\"cred\"}")
      )
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.accessToken").value("access-jwt"))
      .andExpect(jsonPath("$.expiresIn").value(900))
      .andExpect(jsonPath("$.refreshToken").doesNotExist())
      .andExpect(header().string(HttpHeaders.CACHE_CONTROL, containsString("no-store")))
      .andExpect(
        header()
          .string(
            HttpHeaders.SET_COOKIE,
            allOf(
              containsString("refresh_token=new-refresh"),
              containsString("Path=/api/auth"),
              containsString("HttpOnly"),
              containsString("Secure"),
              containsString("SameSite=Strict")
            )
          )
      );
  }

  @Test
  void loginWithGoogleRejectsBlankCredential() throws Exception {
    mockMvc
      .perform(post("/api/auth/google").contentType(MediaType.APPLICATION_JSON).content("{\"credential\":\" \"}"))
      .andExpect(status().isBadRequest());
    verifyNoInteractions(authService);
  }

  @Test
  void loginWithGoogleReturnsForbiddenWhenRegistrationDisabled() throws Exception {
    when(authService.loginWithGoogle(any(), any())).thenThrow(
      new ResponseStatusException(HttpStatus.FORBIDDEN, AuthService.REGISTRATION_DISABLED_MESSAGE)
    );

    mockMvc
      .perform(post("/api/auth/google").contentType(MediaType.APPLICATION_JSON).content("{\"credential\":\"cred\"}"))
      .andExpect(status().isForbidden())
      .andExpect(jsonPath("$.status").value(403))
      .andExpect(jsonPath("$.message").value(AuthService.REGISTRATION_DISABLED_MESSAGE));
  }

  @Test
  void loginWithGoogleReturnsConflictForEmailLinkedToOtherAccount() throws Exception {
    when(authService.loginWithGoogle(any(), any())).thenThrow(
      new ResponseStatusException(HttpStatus.CONFLICT, AuthService.ACCOUNT_CONFLICT_MESSAGE)
    );

    mockMvc
      .perform(post("/api/auth/google").contentType(MediaType.APPLICATION_JSON).content("{\"credential\":\"cred\"}"))
      .andExpect(status().isConflict())
      .andExpect(jsonPath("$.message").value(AuthService.ACCOUNT_CONFLICT_MESSAGE));
  }

  @Test
  void refreshRotatesTokenFromCookie() throws Exception {
    when(authService.refresh("old-refresh")).thenReturn(Optional.of(SESSION));

    mockMvc
      .perform(post("/api/auth/refresh").cookie(new Cookie("refresh_token", "old-refresh")))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.accessToken").value("access-jwt"))
      .andExpect(header().string(HttpHeaders.SET_COOKIE, containsString("refresh_token=new-refresh")));
  }

  @Test
  void refreshReturnsUnauthorizedAndClearsCookieWhenRotationFails() throws Exception {
    when(authService.refresh("reused")).thenReturn(Optional.empty());

    mockMvc
      .perform(post("/api/auth/refresh").cookie(new Cookie("refresh_token", "reused")))
      .andExpect(status().isUnauthorized())
      .andExpect(jsonPath("$.status").value(401))
      .andExpect(jsonPath("$.message").value(AuthController.SESSION_EXPIRED_MESSAGE))
      .andExpect(header().string(HttpHeaders.SET_COOKIE, allOf(containsString("refresh_token="), containsString("Max-Age=0"))));
  }

  @Test
  void refreshWithoutCookiePassesNullToService() throws Exception {
    when(authService.refresh(null)).thenReturn(Optional.empty());

    mockMvc.perform(post("/api/auth/refresh")).andExpect(status().isUnauthorized());
    verify(authService).refresh(null);
  }



  @Test
  void logoutRevokesTokenAndClearsCookie() throws Exception {
    mockMvc
      .perform(post("/api/auth/logout").cookie(new Cookie("refresh_token", "old-refresh")))
      .andExpect(status().isNoContent())
      .andExpect(header().string(HttpHeaders.SET_COOKIE, allOf(containsString("refresh_token="), containsString("Max-Age=0"))));
    verify(authService).logout("old-refresh");
  }

}
