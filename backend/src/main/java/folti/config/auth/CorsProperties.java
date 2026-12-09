package folti.config.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Pattern;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import java.util.List;

@Validated
@ConfigurationProperties("app.cors")
public record CorsProperties(@NotEmpty List<@NotBlank @Pattern(regexp = ORIGIN_PATTERN) String> allowedOrigins) {
  public static final String ORIGIN_PATTERN = "^https?://[^/*$\\s]+/?$";
}
