package app.dto;

public record NotificationReadAllResponse(
        Integer updatedCount,
        String message
) {
}