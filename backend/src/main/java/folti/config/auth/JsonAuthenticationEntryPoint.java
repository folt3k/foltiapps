package folti.config.auth;

import folti.shared.error.dto.ApiErrorDto;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

@RequiredArgsConstructor
@Component
public class JsonAuthenticationEntryPoint implements AuthenticationEntryPoint {
  static final String MESSAGE = "Wymagane zalogowanie.";

  private final JsonMapper jsonMapper;

  @Override
  public void commence(
    HttpServletRequest request,
    HttpServletResponse response,
    AuthenticationException authException
  ) throws IOException {
    var status = HttpStatus.UNAUTHORIZED.value();
    response.setStatus(status);
    response.setHeader(HttpHeaders.WWW_AUTHENTICATE, "Bearer");
    response.setCharacterEncoding(StandardCharsets.UTF_8.name());
    response.setContentType(MediaType.APPLICATION_JSON_VALUE);
    response.getWriter().write(jsonMapper.writeValueAsString(new ApiErrorDto(status, MESSAGE)));
  }
}
