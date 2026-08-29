package app.dto;

import java.time.OffsetDateTime;

public record CreateBookingRequest(
        Long roomId,
        String bookingFor,
        String groupName,
        Integer attendeeCount,
        String title,
        String purpose,
        OffsetDateTime startTime,
        OffsetDateTime endTime
) {
}