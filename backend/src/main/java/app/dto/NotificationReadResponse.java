package app.dto;

import app.entity.Notification;
import java.time.OffsetDateTime;

public record NotificationReadResponse(
        Long id,
        Boolean read,
        OffsetDateTime readAt
) {

    public static NotificationReadResponse from(Notification notification) {
        return new NotificationReadResponse(
                notification.getId(),
                Boolean.TRUE.equals(notification.getIsRead()),
                notification.getReadAt()
        );
    }
}