package folti.shared.auth;

import folti.shared.user.entity.User;

public sealed interface RotationResult {
  record Rotated(User user, IssuedRefreshToken refreshToken) implements RotationResult {}

  record Reused() implements RotationResult {}

  record Invalid() implements RotationResult {}
}
