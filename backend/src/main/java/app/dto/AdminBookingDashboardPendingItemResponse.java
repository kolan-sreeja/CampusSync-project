package app.dto;

import app.entity.Booking;
import java.time.OffsetDateTime;

public record AdminBookingDashboardPendingItemResponse(
        Long id,
        String bookingCode,
        String requesterName,
        String roomCode,
        OffsetDateTime startTime,
        OffsetDateTime endTime,
        String status
) {

    public static AdminBookingDashboardPendingItemResponse from(Booking booking) {
        return new AdminBookingDashboardPendingItemResponse(
                booking.getId(),
                booking.getBookingCode(),
                booking.getRequester() == null ? null : booking.getRequester().getFullName(),
                booking.getRoom() == null ? null : booking.getRoom().getCode(),
                booking.getStartTime(),
                booking.getEndTime(),
                booking.getStatus()
        );
    }
}