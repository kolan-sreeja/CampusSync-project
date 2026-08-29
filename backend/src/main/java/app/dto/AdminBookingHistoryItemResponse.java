package app.dto;

import app.entity.Booking;
import java.time.OffsetDateTime;

public record AdminBookingHistoryItemResponse(
        Long id,
        String bookingCode,
        String title,
        String requesterName,
        String roomCode,
        OffsetDateTime startTime,
        OffsetDateTime endTime,
        String status,
        String decidedByName,
        OffsetDateTime decidedAt,
        String rejectionReason
) {

    public static AdminBookingHistoryItemResponse from(Booking booking) {
        return new AdminBookingHistoryItemResponse(
                booking.getId(),
                booking.getBookingCode(),
                booking.getTitle(),
                booking.getRequester() == null ? null : booking.getRequester().getFullName(),
                booking.getRoom() == null ? null : booking.getRoom().getCode(),
                booking.getStartTime(),
                booking.getEndTime(),
                booking.getStatus(),
                booking.getDecidedBy() == null ? null : booking.getDecidedBy().getFullName(),
                booking.getDecidedAt(),
                booking.getRejectionReason()
        );
    }
}