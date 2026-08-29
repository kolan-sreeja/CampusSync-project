package app.dto;

import java.time.Instant;

public record HealthResponse(
        String status,
        String message,
        String database,
        String user,
        Instant serverTime,
        long roomCount
) {
}
