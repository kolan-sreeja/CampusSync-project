package app.dto;

import app.entity.Booking;
import java.time.OffsetDateTime;

public record AdminPendingBookingItemResponse(
        Long id,
        String bookingCode,
        String requesterName,
        String studentCode,
        String roomCode,
        String roomName,
        String bookingFor,
        Integer attendeeCount,
        String title,
        OffsetDateTime startTime,
        OffsetDateTime endTime,
        String status,
        Boolean hasConflict
) {

    public static AdminPendingBookingItemResponse from(Booking booking, boolean hasConflict) {
        return new AdminPendingBookingItemResponse(
                booking.getId(),
                booking.getBookingCode(),
                booking.getRequester() == null ? null : booking.getRequester().getFullName(),
                booking.getRequester() == null ? null : booking.getRequester().getStudentCode(),
                booking.getRoom() == null ? null : booking.getRoom().getCode(),
                booking.getRoom() == null ? null : booking.getRoom().getName(),
                booking.getBookingFor(),
                booking.getAttendeeCount(),
                booking.getTitle(),
                booking.getStartTime(),
                booking.getEndTime(),
                booking.getStatus(),
                hasConflict
        );
    }
}