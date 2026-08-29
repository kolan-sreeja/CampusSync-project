package app.dto;

import app.entity.Booking;
import java.time.OffsetDateTime;

public record AdminBookingDashboardTodayItemResponse(
        Long id,
        String bookingCode,
        String title,
        String roomCode,
        OffsetDateTime startTime,
        OffsetDateTime endTime,
        String status
) {

    public static AdminBookingDashboardTodayItemResponse from(Booking booking) {
        return new AdminBookingDashboardTodayItemResponse(
                booking.getId(),
                booking.getBookingCode(),
                booking.getTitle(),
                booking.getRoom() == null ? null : booking.getRoom().getCode(),
                booking.getStartTime(),
                booking.getEndTime(),
                booking.getStatus()
        );
    }
}