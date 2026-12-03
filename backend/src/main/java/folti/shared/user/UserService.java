package folti.shared.user;

import folti.shared.family.repository.FamilyRepository;
import folti.shared.user.dto.CurrentUserDto;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@RequiredArgsConstructor
@Service
public class UserService {
  private final CurrentUserProvider currentUserProvider;
  private final FamilyRepository familyRepository;
  private final UserMapper userMapper;

  public CurrentUserDto findCurrentUser() {
    var user = currentUserProvider.currentUser();
    var family = familyRepository
      .findById(user.getFamilyId())
      .orElseThrow(() -> new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Brak rodziny użytkownika."));
    return userMapper.toCurrentUserDto(user, family);
  }
}
