package app.security;

import java.time.Instant;

public record TokenClaims(
        Long userId,
        String email,
        String role,
        String tokenType,
        Instant issuedAt,
        Instant expiresAt
) {
}
