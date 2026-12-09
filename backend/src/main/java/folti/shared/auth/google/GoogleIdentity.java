package folti.shared.auth.google;

public record GoogleIdentity(String sub, String email, boolean emailVerified, String name) {}
