package app.dto;

import app.entity.Booking;
import java.time.OffsetDateTime;

public record AdminBookingDetailConflictItemResponse(
        Long bookingId,
        String requesterName,
        OffsetDateTime startTime,
        OffsetDateTime endTime,
        String status
) {

    public static AdminBookingDetailConflictItemResponse from(Booking booking) {
        return new AdminBookingDetailConflictItemResponse(
                booking.getId(),
                booking.getRequester() == null ? null : booking.getRequester().getFullName(),
                booking.getStartTime(),
                booking.getEndTime(),
                booking.getStatus()
        );
    }
}