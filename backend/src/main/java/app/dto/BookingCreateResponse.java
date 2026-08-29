package app.dto;

import app.entity.Booking;
import java.time.OffsetDateTime;

public record BookingCreateResponse(
        Long id,
        String bookingCode,
        String roomCode,
        String roomName,
        String bookingFor,
        String groupName,
        Integer attendeeCount,
        String title,
        String purpose,
        OffsetDateTime startTime,
        OffsetDateTime endTime,
        String status
) {

    public static BookingCreateResponse from(Booking booking) {
        return new BookingCreateResponse(
                booking.getId(),
                booking.getBookingCode(),
                booking.getRoom().getCode(),
                booking.getRoom().getName(),
                booking.getBookingFor(),
                booking.getGroupName(),
                booking.getAttendeeCount(),
                booking.getTitle(),
                booking.getPurpose(),
                booking.getStartTime(),
                booking.getEndTime(),
                booking.getStatus()
        );
    }
}