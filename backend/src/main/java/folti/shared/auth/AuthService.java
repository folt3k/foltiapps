package folti.shared.auth;

import folti.config.auth.AuthProperties;
import folti.shared.auth.google.GoogleIdTokenVerifier;
import folti.shared.auth.google.GoogleIdentity;
import folti.shared.family.entity.Family;
import folti.shared.family.repository.FamilyRepository;
import folti.shared.user.entity.User;
import folti.shared.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

@Slf4j
@RequiredArgsConstructor
@Service
public class AuthService {
  static final int MAX_NAME_LENGTH = 255;
  static final String CONCURRENT_LOGIN_MESSAGE = "Logowanie jest już w toku. Spróbuj ponownie.";
  static final String REGISTRATION_DISABLED_MESSAGE = "Rejestracja nowych kont jest obecnie wyłączona.";
  static final String ACCOUNT_CONFLICT_MESSAGE = "Ten adres e-mail jest powiązany z innym kontem Google.";

  private final GoogleIdTokenVerifier googleIdTokenVerifier;
  private final UserRepository userRepository;
  private final FamilyRepository familyRepository;
  private final AccessTokenService accessTokenService;
  private final RefreshTokenService refreshTokenService;
  private final AuthProperties authProperties;
  private final TransactionTemplate transactionTemplate;

  public AuthSession loginWithGoogle(String credential, String userAgent) {
    var identity = googleIdTokenVerifier.verify(credential);
    try {
      return establishSession(identity, userAgent);
    } catch (DataIntegrityViolationException e) {
      log.info("Równoległe pierwsze logowanie tym samym kontem Google, ponawiam.");
      try {
        return establishSession(identity, userAgent);
      } catch (DataIntegrityViolationException retryException) {
        throw new ResponseStatusException(HttpStatus.CONFLICT, CONCURRENT_LOGIN_MESSAGE);
      }
    }
  }

  public Optional<AuthSession> refresh(String rawRefreshToken) {
    return switch (refreshTokenService.rotate(rawRefreshToken)) {
      case RotationResult.Rotated rotated -> Optional.of(
        new AuthSession(accessTokenService.createToken(rotated.user()), rotated.refreshToken())
      );
      case RotationResult.Reused _, RotationResult.Invalid _ -> Optional.empty();
    };
  }

  public void logout(String rawRefreshToken) {
    refreshTokenService.revoke(rawRefreshToken);
  }

  private AuthSession establishSession(GoogleIdentity identity, String userAgent) {
    return transactionTemplate.execute((status) -> {
      var user = findOrLinkUser(identity).orElseGet(() -> register(identity));
      var refreshToken = refreshTokenService.create(user, userAgent);
      return new AuthSession(accessTokenService.createToken(user), refreshToken);
    });
  }

  private Optional<User> findOrLinkUser(GoogleIdentity identity) {
    var bySub = userRepository.findByGoogleSub(identity.sub());
    if (bySub.isPresent()) {
      return bySub;
    }
    var byEmail = userRepository.findByEmailIgnoreCase(identity.email());
    if (byEmail.isEmpty()) {
      return Optional.empty();
    }
    var user = byEmail.get();
    if (user.getGoogleSub() != null) {
      throw new ResponseStatusException(HttpStatus.CONFLICT, ACCOUNT_CONFLICT_MESSAGE);
    }
    user.setGoogleSub(identity.sub());
    log.info("Powiązano konto Google z użytkownikiem. userId={}", user.getId());
    return Optional.of(userRepository.save(user));
  }

  private User register(GoogleIdentity identity) {
    if (!authProperties.registrationEnabled()) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, REGISTRATION_DISABLED_MESSAGE);
    }
    var family = familyRepository.save(new Family());
    var user = new User();
    user.setName(displayName(identity));
    user.setEmail(identity.email());
    user.setGoogleSub(identity.sub());
    user.setFamilyId(family.getId());
    var saved = userRepository.save(user);
    log.info("Zarejestrowano nowego użytkownika. userId={}, familyId={}", saved.getId(), saved.getFamilyId());
    return saved;
  }

  private static String displayName(GoogleIdentity identity) {
    var name = identity.name() == null || identity.name().isBlank() ? identity.email() : identity.name();
    return name.length() > MAX_NAME_LENGTH ? name.substring(0, MAX_NAME_LENGTH) : name;
  }
}
