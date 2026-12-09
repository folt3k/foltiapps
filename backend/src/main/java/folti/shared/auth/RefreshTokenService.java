package folti.shared.auth;

import folti.config.auth.AuthProperties;
import folti.shared.auth.entity.RefreshToken;
import folti.shared.auth.repository.RefreshTokenRepository;
import folti.shared.user.entity.User;
import folti.shared.user.repository.UserRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;

@Slf4j
@RequiredArgsConstructor
@Service
public class RefreshTokenService {
  static final int TOKEN_BYTES = 32;
  static final int MAX_TOKEN_LENGTH = 128;
  static final int MAX_USER_AGENT_LENGTH = 255;
  static final Duration CLEANUP_RETENTION = Duration.ofDays(7);

  private static final SecureRandom SECURE_RANDOM = new SecureRandom();

  private final RefreshTokenRepository refreshTokenRepository;
  private final UserRepository userRepository;
  private final AuthProperties authProperties;
  private final Clock clock;

  @Transactional
  public IssuedRefreshToken create(User user, String userAgent) {
    var now = clock.instant();
    var sessionExpiresAt = now.plus(authProperties.refresh().absoluteTtl());
    return store(user.getId(), UUID.randomUUID(), sessionExpiresAt, truncate(userAgent), now);
  }

  @Transactional
  public RotationResult rotate(String rawToken) {
    if (!isWellFormed(rawToken)) {
      return new RotationResult.Invalid();
    }
    var found = refreshTokenRepository.findByTokenHash(hash(rawToken));
    if (found.isEmpty()) {
      return new RotationResult.Invalid();
    }
    var token = found.get();
    var now = clock.instant();
    if (token.getRevokedAt() != null || token.getUsedAt() != null) {
      refreshTokenRepository.revokeSession(token.getSessionId(), now);
      log.warn(
        "Wykryto ponowne użycie refresh tokenu. Unieważniono sesję. userId={}, sessionId={}",
        token.getUserId(),
        token.getSessionId()
      );
      return new RotationResult.Reused();
    }
    if (!token.getExpiresAt().isAfter(now) || !token.getSessionExpiresAt().isAfter(now)) {
      return new RotationResult.Invalid();
    }
    var user = userRepository.findById(token.getUserId());
    if (user.isEmpty()) {
      return new RotationResult.Invalid();
    }
    token.setUsedAt(now);
    refreshTokenRepository.save(token);
    var issued = store(token.getUserId(), token.getSessionId(), token.getSessionExpiresAt(), token.getUserAgent(), now);
    return new RotationResult.Rotated(user.get(), issued);
  }

  @Transactional
  public void revoke(String rawToken) {
    if (!isWellFormed(rawToken)) {
      return;
    }
    refreshTokenRepository
      .findByTokenHash(hash(rawToken))
      .ifPresent((token) -> refreshTokenRepository.revokeSession(token.getSessionId(), clock.instant()));
  }

  @Transactional
  public void revokeAll(Long userId) {
    refreshTokenRepository.revokeAllByUserId(userId, clock.instant());
  }

  @Scheduled(cron = "0 0 4 * * *")
  @Transactional
  public void purgeExpired() {
    var removed = refreshTokenRepository.deleteAllByExpiresAtBefore(clock.instant().minus(CLEANUP_RETENTION));
    if (removed > 0) {
      log.info("Usunięto {} wygasłych refresh tokenów.", removed);
    }
  }

  private IssuedRefreshToken store(Long userId, UUID sessionId, Instant sessionExpiresAt, String userAgent, Instant now) {
    var rawToken = generateToken();
    var slidingExpiresAt = now.plus(authProperties.refresh().ttl());
    var expiresAt = slidingExpiresAt.isBefore(sessionExpiresAt) ? slidingExpiresAt : sessionExpiresAt;
    var token = new RefreshToken();
    token.setUserId(userId);
    token.setSessionId(sessionId);
    token.setTokenHash(hash(rawToken));
    token.setExpiresAt(expiresAt);
    token.setSessionExpiresAt(sessionExpiresAt);
    token.setUserAgent(userAgent);
    refreshTokenRepository.save(token);
    return new IssuedRefreshToken(rawToken, expiresAt);
  }

  static String hash(String rawToken) {
    try {
      var digest = MessageDigest.getInstance("SHA-256").digest(rawToken.getBytes(StandardCharsets.US_ASCII));
      return HexFormat.of().formatHex(digest);
    } catch (NoSuchAlgorithmException e) {
      throw new IllegalStateException(e);
    }
  }

  private static String generateToken() {
    var bytes = new byte[TOKEN_BYTES];
    SECURE_RANDOM.nextBytes(bytes);
    return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
  }

  private static boolean isWellFormed(String rawToken) {
    return rawToken != null && !rawToken.isBlank() && rawToken.length() <= MAX_TOKEN_LENGTH;
  }

  private static String truncate(String userAgent) {
    if (userAgent == null || userAgent.isBlank()) {
      return null;
    }
    return userAgent.length() > MAX_USER_AGENT_LENGTH ? userAgent.substring(0, MAX_USER_AGENT_LENGTH) : userAgent;
  }
}
