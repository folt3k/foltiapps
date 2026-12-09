package folti.shared.auth;

import folti.shared.auth.entity.RefreshToken;
import folti.shared.auth.repository.RefreshTokenRepository;
import folti.shared.user.entity.User;
import folti.shared.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.HexFormat;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RefreshTokenServiceTest {
  private static final Instant NOW = Instant.parse("2026-12-08T10:00:00Z");
  private static final String RAW_TOKEN = "raw-refresh-token";
  private static final UUID SESSION_ID = UUID.fromString("11111111-2222-3333-4444-555555555555");

  @Mock
  private RefreshTokenRepository refreshTokenRepository;

  @Mock
  private UserRepository userRepository;

  private RefreshTokenService service;

  @BeforeEach
  void setUp() {
    service = new RefreshTokenService(
      refreshTokenRepository,
      userRepository,
      AuthTestProperties.create(false),
      Clock.fixed(NOW, ZoneOffset.UTC)
    );
  }

  private static User user() {
    var user = new User();
    user.setId(7L);
    user.setFamilyId(10L);
    user.setEmail("john@example.com");
    user.setName("John");
    return user;
  }

  private static String sha256(String value) throws Exception {
    return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.US_ASCII)));
  }

  private static RefreshToken storedToken() {
    var token = new RefreshToken();
    token.setId(1L);
    token.setUserId(7L);
    token.setSessionId(SESSION_ID);
    token.setTokenHash(RefreshTokenService.hash(RAW_TOKEN));
    token.setExpiresAt(NOW.plus(Duration.ofDays(10)));
    token.setSessionExpiresAt(NOW.plus(Duration.ofDays(20)));
    token.setUserAgent("Firefox");
    return token;
  }

  @Test
  void hashIsHexEncodedSha256() throws Exception {
    assertThat(RefreshTokenService.hash(RAW_TOKEN)).isEqualTo(sha256(RAW_TOKEN)).hasSize(64);
  }

  @Test
  void createStoresOnlyHashOfNewToken() {
    var issued = service.create(user(), "Firefox");

    var captor = ArgumentCaptor.forClass(RefreshToken.class);
    verify(refreshTokenRepository).save(captor.capture());
    var saved = captor.getValue();
    assertThat(issued.value()).isNotBlank().hasSizeGreaterThanOrEqualTo(43);
    assertThat(saved.getTokenHash()).isEqualTo(RefreshTokenService.hash(issued.value())).isNotEqualTo(issued.value());
    assertThat(saved.getUserId()).isEqualTo(7L);
    assertThat(saved.getSessionId()).isNotNull();
    assertThat(saved.getUserAgent()).isEqualTo("Firefox");
    assertThat(saved.getExpiresAt()).isEqualTo(NOW.plus(Duration.ofDays(30)));
    assertThat(saved.getSessionExpiresAt()).isEqualTo(NOW.plus(Duration.ofDays(90)));
    assertThat(issued.expiresAt()).isEqualTo(saved.getExpiresAt());
  }

  @Test
  void createGeneratesUniqueTokensAndSessions() {
    var first = service.create(user(), null);
    var second = service.create(user(), null);

    var captor = ArgumentCaptor.forClass(RefreshToken.class);
    verify(refreshTokenRepository, times(2)).save(captor.capture());
    assertThat(first.value()).isNotEqualTo(second.value());
    assertThat(captor.getAllValues().get(0).getSessionId()).isNotEqualTo(captor.getAllValues().get(1).getSessionId());
  }

  @Test
  void createTruncatesLongUserAgentAndIgnoresBlank() {
    service.create(user(), "a".repeat(400));
    service.create(user(), "   ");

    var captor = ArgumentCaptor.forClass(RefreshToken.class);
    verify(refreshTokenRepository, times(2)).save(captor.capture());
    assertThat(captor.getAllValues().get(0).getUserAgent()).hasSize(255);
    assertThat(captor.getAllValues().get(1).getUserAgent()).isNull();
  }

  @Test
  void rotateMarksTokenUsedAndIssuesNewTokenInSameSession() {
    var stored = storedToken();
    var user = user();
    when(refreshTokenRepository.findByTokenHash(RefreshTokenService.hash(RAW_TOKEN))).thenReturn(Optional.of(stored));
    when(userRepository.findById(7L)).thenReturn(Optional.of(user));

    var result = service.rotate(RAW_TOKEN);

    assertThat(result).isInstanceOf(RotationResult.Rotated.class);
    var rotated = (RotationResult.Rotated) result;
    assertThat(rotated.user()).isSameAs(user);
    assertThat(rotated.refreshToken().value()).isNotEqualTo(RAW_TOKEN);
    assertThat(stored.getUsedAt()).isEqualTo(NOW);
    var captor = ArgumentCaptor.forClass(RefreshToken.class);
    verify(refreshTokenRepository, times(2)).save(captor.capture());
    var created = captor.getAllValues().get(1);
    assertThat(created.getSessionId()).isEqualTo(SESSION_ID);
    assertThat(created.getTokenHash()).isEqualTo(RefreshTokenService.hash(rotated.refreshToken().value()));
    assertThat(created.getSessionExpiresAt()).isEqualTo(stored.getSessionExpiresAt());
    assertThat(created.getUserAgent()).isEqualTo("Firefox");
    assertThat(created.getUsedAt()).isNull();
    verify(refreshTokenRepository, never()).revokeSession(any(), any());
  }

  @Test
  void rotateCapsSlidingExpiryAtSessionExpiry() {
    var stored = storedToken();
    when(refreshTokenRepository.findByTokenHash(any())).thenReturn(Optional.of(stored));
    when(userRepository.findById(7L)).thenReturn(Optional.of(user()));

    var rotated = (RotationResult.Rotated) service.rotate(RAW_TOKEN);

    assertThat(rotated.refreshToken().expiresAt()).isEqualTo(NOW.plus(Duration.ofDays(20)));
  }

  @Test
  void rotateOfAlreadyUsedTokenRevokesWholeSession() {
    var stored = storedToken();
    stored.setUsedAt(NOW.minusSeconds(30));
    when(refreshTokenRepository.findByTokenHash(any())).thenReturn(Optional.of(stored));

    var result = service.rotate(RAW_TOKEN);

    assertThat(result).isInstanceOf(RotationResult.Reused.class);
    verify(refreshTokenRepository).revokeSession(SESSION_ID, NOW);
    verify(refreshTokenRepository, never()).save(any());
    verifyNoInteractions(userRepository);
  }

  @Test
  void rotateOfRevokedTokenRevokesWholeSession() {
    var stored = storedToken();
    stored.setRevokedAt(NOW.minusSeconds(30));
    when(refreshTokenRepository.findByTokenHash(any())).thenReturn(Optional.of(stored));

    assertThat(service.rotate(RAW_TOKEN)).isInstanceOf(RotationResult.Reused.class);
    verify(refreshTokenRepository).revokeSession(SESSION_ID, NOW);
    verify(refreshTokenRepository, never()).save(any());
  }

  @Test
  void rotateOfExpiredTokenIsInvalid() {
    var stored = storedToken();
    stored.setExpiresAt(NOW);
    when(refreshTokenRepository.findByTokenHash(any())).thenReturn(Optional.of(stored));

    assertThat(service.rotate(RAW_TOKEN)).isInstanceOf(RotationResult.Invalid.class);
    verify(refreshTokenRepository, never()).save(any());
    verify(refreshTokenRepository, never()).revokeSession(any(), any());
  }

  @Test
  void rotateAfterAbsoluteSessionExpiryIsInvalid() {
    var stored = storedToken();
    stored.setSessionExpiresAt(NOW.minusSeconds(1));
    when(refreshTokenRepository.findByTokenHash(any())).thenReturn(Optional.of(stored));

    assertThat(service.rotate(RAW_TOKEN)).isInstanceOf(RotationResult.Invalid.class);
    verify(refreshTokenRepository, never()).save(any());
  }

  @Test
  void rotateOfUnknownTokenIsInvalid() {
    when(refreshTokenRepository.findByTokenHash(any())).thenReturn(Optional.empty());

    assertThat(service.rotate(RAW_TOKEN)).isInstanceOf(RotationResult.Invalid.class);
    verify(refreshTokenRepository, never()).save(any());
  }

  @Test
  void rotateForDeletedUserIsInvalid() {
    when(refreshTokenRepository.findByTokenHash(any())).thenReturn(Optional.of(storedToken()));
    when(userRepository.findById(7L)).thenReturn(Optional.empty());

    assertThat(service.rotate(RAW_TOKEN)).isInstanceOf(RotationResult.Invalid.class);
    verify(refreshTokenRepository, never()).save(any());
  }

  @ParameterizedTest
  @NullAndEmptySource
  @ValueSource(strings = { "   " })
  void rotateOfMissingTokenIsInvalidWithoutQuery(String rawToken) {
    assertThat(service.rotate(rawToken)).isInstanceOf(RotationResult.Invalid.class);
    verifyNoInteractions(refreshTokenRepository, userRepository);
  }

  @Test
  void rotateOfTooLongTokenIsInvalidWithoutQuery() {
    assertThat(service.rotate("a".repeat(129))).isInstanceOf(RotationResult.Invalid.class);
    verifyNoInteractions(refreshTokenRepository);
  }

  @Test
  void revokeRevokesSessionOfToken() {
    when(refreshTokenRepository.findByTokenHash(RefreshTokenService.hash(RAW_TOKEN))).thenReturn(Optional.of(storedToken()));

    service.revoke(RAW_TOKEN);

    verify(refreshTokenRepository).revokeSession(SESSION_ID, NOW);
  }

  @Test
  void revokeIgnoresUnknownAndMissingToken() {
    when(refreshTokenRepository.findByTokenHash(any())).thenReturn(Optional.empty());

    service.revoke(RAW_TOKEN);
    service.revoke(null);

    verify(refreshTokenRepository, times(1)).findByTokenHash(any());
    verify(refreshTokenRepository, never()).revokeSession(any(), any());
  }

  @Test
  void revokeAllRevokesTokensOfUser() {
    service.revokeAll(7L);

    verify(refreshTokenRepository).revokeAllByUserId(7L, NOW);
  }

  @Test
  void purgeExpiredRemovesTokensOlderThanRetention() {
    service.purgeExpired();

    verify(refreshTokenRepository).deleteAllByExpiresAtBefore(NOW.minus(Duration.ofDays(7)));
  }
}
