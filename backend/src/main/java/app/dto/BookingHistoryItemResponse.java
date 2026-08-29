package app.dto;

import app.entity.BookingStatusHistory;
import java.time.OffsetDateTime;

public record BookingHistoryItemResponse(
        String fromStatus,
        String toStatus,
        String reason,
        OffsetDateTime createdAt
) {

    public static BookingHistoryItemResponse from(BookingStatusHistory history) {
        return new BookingHistoryItemResponse(
                history.getFromStatus(),
                history.getToStatus(),
                history.getReason(),
                history.getCreatedAt()
        );
    }
}