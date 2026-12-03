package folti.shared.user;

import folti.shared.user.entity.User;
import folti.shared.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@RequiredArgsConstructor
@Component
public class CurrentUserProvider {
  private final UserRepository userRepository;

  public User currentUser() {
    return userRepository
      .findFirstByOrderByCreatedAtAsc()
      .orElseThrow(() -> new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Brak użytkownika w bazie."));
  }

  public Long currentFamilyId() {
    return currentUser().getFamilyId();
  }
}
