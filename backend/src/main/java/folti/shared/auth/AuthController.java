package folti.shared.auth;

import folti.shared.auth.dto.AccessTokenDto;
import folti.shared.auth.dto.GoogleLoginDto;
import folti.shared.error.dto.ApiErrorDto;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.util.WebUtils;

@RequiredArgsConstructor
@RestController
@RequestMapping("/api/auth")
public class AuthController {
  static final String SESSION_EXPIRED_MESSAGE = "Sesja wygasła. Zaloguj się ponownie.";

  private final AuthService authService;
  private final RefreshTokenCookieFactory cookieFactory;

  @PostMapping("/google")
  ResponseEntity<AccessTokenDto> loginWithGoogle(
    @Valid @RequestBody GoogleLoginDto dto,
    @RequestHeader(value = HttpHeaders.USER_AGENT, required = false) String userAgent
  ) {
    return toResponse(authService.loginWithGoogle(dto.credential(), userAgent));
  }

  @PostMapping("/refresh")
  ResponseEntity<?> refresh(HttpServletRequest request) {
    return authService
      .refresh(readRefreshToken(request))
      .<ResponseEntity<?>>map(this::toResponse)
      .orElseGet(() ->
        ResponseEntity
          .status(HttpStatus.UNAUTHORIZED)
          .cacheControl(CacheControl.noStore())
          .header(HttpHeaders.SET_COOKIE, cookieFactory.clear().toString())
          .body(new ApiErrorDto(HttpStatus.UNAUTHORIZED.value(), SESSION_EXPIRED_MESSAGE))
      );
  }

  @PostMapping("/logout")
  ResponseEntity<Void> logout(HttpServletRequest request) {
    authService.logout(readRefreshToken(request));
    return ResponseEntity
      .noContent()
      .cacheControl(CacheControl.noStore())
      .header(HttpHeaders.SET_COOKIE, cookieFactory.clear().toString())
      .build();
  }

  private ResponseEntity<AccessTokenDto> toResponse(AuthSession session) {
    return ResponseEntity
      .ok()
      .cacheControl(CacheControl.noStore())
      .header(HttpHeaders.SET_COOKIE, cookieFactory.create(session.refreshToken()).toString())
      .body(new AccessTokenDto(session.accessToken().value(), session.accessToken().expiresIn()));
  }

  private String readRefreshToken(HttpServletRequest request) {
    var cookie = WebUtils.getCookie(request, cookieFactory.cookieName());
    return cookie == null ? null : cookie.getValue();
  }
}
