package app.dto;

import app.entity.Booking;
import java.time.OffsetDateTime;

public record BookingCancelResponse(
        Long id,
        String bookingCode,
        String status,
        String cancellationReason,
        OffsetDateTime cancelledAt
) {

    public static BookingCancelResponse from(Booking booking) {
        return new BookingCancelResponse(
                booking.getId(),
                booking.getBookingCode(),
                booking.getStatus(),
                booking.getCancellationReason(),
                booking.getCancelledAt()
        );
    }
}