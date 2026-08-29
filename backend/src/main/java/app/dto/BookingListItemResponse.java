package app.dto;

import app.entity.Booking;
import java.time.OffsetDateTime;

public record BookingListItemResponse(
        Long id,
        String bookingCode,
        String title,
        String roomCode,
        String roomName,
        OffsetDateTime startTime,
        OffsetDateTime endTime,
        String bookingFor,
        Integer attendeeCount,
        String status
) {

    public static BookingListItemResponse from(Booking booking) {
        return new BookingListItemResponse(
                booking.getId(),
                booking.getBookingCode(),
                booking.getTitle(),
                booking.getRoom() == null ? null : booking.getRoom().getCode(),
                booking.getRoom() == null ? null : booking.getRoom().getName(),
                booking.getStartTime(),
                booking.getEndTime(),
                booking.getBookingFor(),
                booking.getAttendeeCount(),
                booking.getStatus()
        );
    }
}