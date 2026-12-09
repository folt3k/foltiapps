package folti.shared.auth;

public record AuthSession(AccessToken accessToken, IssuedRefreshToken refreshToken) {}
