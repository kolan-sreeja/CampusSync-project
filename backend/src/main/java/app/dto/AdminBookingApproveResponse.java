package app.dto;

import app.entity.Booking;
import java.time.OffsetDateTime;

public record AdminBookingApproveResponse(
        Long id,
        String bookingCode,
        String status,
        AdminBookingDecisionUserResponse decidedBy,
        OffsetDateTime decidedAt
) {

    public static AdminBookingApproveResponse from(Booking booking) {
        return new AdminBookingApproveResponse(
                booking.getId(),
                booking.getBookingCode(),
                booking.getStatus(),
                AdminBookingDecisionUserResponse.from(booking.getDecidedBy()),
                booking.getDecidedAt()
        );
    }
}