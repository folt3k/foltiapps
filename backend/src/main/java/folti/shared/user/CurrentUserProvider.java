package folti.shared.user;

import folti.config.auth.JwtConfig;
import folti.shared.user.entity.User;
import folti.shared.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@RequiredArgsConstructor
@Component
public class CurrentUserProvider {
  private final UserRepository userRepository;

  public User currentUser() {
    return userRepository.findById(currentUserId()).orElseThrow(this::unauthorized);
  }

  public Long currentUserId() {
    return Long.valueOf(currentJwt().getSubject());
  }

  public Long currentFamilyId() {
    return Long.valueOf(currentJwt().getClaimAsString(JwtConfig.FAMILY_ID_CLAIM));
  }

  private Jwt currentJwt() {
   var authentication = (JwtAuthenticationToken) SecurityContextHolder.getContext().getAuthentication();

    if (authentication != null ) {
      return authentication.getToken();
    }
    throw unauthorized();
  }

  private ResponseStatusException unauthorized() {
    return new ResponseStatusException(HttpStatus.UNAUTHORIZED);
  }
}
