package app.security;

public record AuthenticatedUser(
        Long id,
        String email,
        String role
) {
}
