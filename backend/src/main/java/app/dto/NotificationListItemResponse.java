package app.dto;

import app.entity.Notification;
import java.time.OffsetDateTime;

public record NotificationListItemResponse(
        Long id,
        Long bookingId,
        String title,
        String message,
        Boolean read,
        OffsetDateTime createdAt
) {

    public static NotificationListItemResponse from(Notification notification) {
        return new NotificationListItemResponse(
                notification.getId(),
                notification.getBooking() == null ? null : notification.getBooking().getId(),
                notification.getTitle(),
                notification.getMessage(),
                Boolean.TRUE.equals(notification.getIsRead()),
                notification.getCreatedAt()
        );
    }
}