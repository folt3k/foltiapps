package folti.shared.auth;

import folti.config.auth.AuthProperties;
import folti.shared.auth.google.GoogleIdentity;
import folti.shared.family.entity.Family;
import folti.shared.family.repository.FamilyRepository;
import folti.shared.user.entity.User;
import folti.shared.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

@Slf4j
@RequiredArgsConstructor
@Service
public class AuthSessionService {
  static final int MAX_NAME_LENGTH = 255;
  static final String REGISTRATION_DISABLED_MESSAGE = "Rejestracja nowych kont jest obecnie wyłączona.";
  static final String ACCOUNT_CONFLICT_MESSAGE = "Ten adres e-mail jest powiązany z innym kontem Google.";

  private final UserRepository userRepository;
  private final FamilyRepository familyRepository;
  private final AccessTokenService accessTokenService;
  private final RefreshTokenService refreshTokenService;
  private final AuthProperties authProperties;

  @Transactional
  public AuthSession establish(GoogleIdentity identity) {
    var user = findUser(identity).orElseGet(() -> register(identity));
    var accessToken = accessTokenService.createToken(user);
    var refreshToken = refreshTokenService.create(user);
    return new AuthSession(accessToken, refreshToken);
  }

  private Optional<User> findUser(GoogleIdentity identity) {
    return userRepository.findByGoogleSub(identity.sub());
  }

  private User register(GoogleIdentity identity) {
    if (!authProperties.registrationEnabled()) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, REGISTRATION_DISABLED_MESSAGE);
    }
    var family = familyRepository.save(new Family());
    var user = createUser(identity, family);

    return userRepository.save(user);
  }
  
  private User createUser(GoogleIdentity identity, Family family) {
    var user = new User();
    user.setName(identity.name());
    user.setEmail(identity.email());
    user.setGoogleSub(identity.sub());
    user.setFamilyId(family.getId());
    
    return user; 
  }

  private static String displayName(GoogleIdentity identity) {
    var name = identity.name() == null || identity.name().isBlank() ? identity.email() : identity.name();
    return name.length() > MAX_NAME_LENGTH ? name.substring(0, MAX_NAME_LENGTH) : name;
  }
}
