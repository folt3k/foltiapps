package folti.shared.auth;

import java.time.Instant;

public record IssuedRefreshToken(String value, Instant expiresAt) {}
