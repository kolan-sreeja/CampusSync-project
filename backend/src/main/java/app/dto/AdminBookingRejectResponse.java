package app.dto;

import app.entity.Booking;
import java.time.OffsetDateTime;

public record AdminBookingRejectResponse(
        Long id,
        String bookingCode,
        String status,
        String rejectionReason,
        OffsetDateTime decidedAt
) {

    public static AdminBookingRejectResponse from(Booking booking) {
        return new AdminBookingRejectResponse(
                booking.getId(),
                booking.getBookingCode(),
                booking.getStatus(),
                booking.getRejectionReason(),
                booking.getDecidedAt()
        );
    }
}