package app.dto;

import app.entity.Booking;
import java.time.OffsetDateTime;

public record RoomScheduleItemResponse(
        Long bookingId,
        String title,
        String status,
        OffsetDateTime startTime,
        OffsetDateTime endTime,
        String requesterName
) {

    public static RoomScheduleItemResponse from(Booking booking) {
        return new RoomScheduleItemResponse(
                booking.getId(),
                booking.getTitle(),
                booking.getStatus(),
                booking.getStartTime(),
                booking.getEndTime(),
                booking.getRequester() == null ? null : booking.getRequester().getFullName()
        );
    }
}