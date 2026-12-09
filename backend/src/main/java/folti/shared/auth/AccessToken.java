package folti.shared.auth;

public record AccessToken(String value, long expiresIn) {}
