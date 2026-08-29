package app.service;

import app.dto.NotificationListItemResponse;
import app.dto.NotificationReadAllResponse;
import app.dto.NotificationReadResponse;
import app.entity.Notification;
import app.entity.User;
import app.exception.ApiException;
import app.repository.NotificationRepository;
import app.repository.UserRepository;
import app.security.AuthenticatedUser;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Objects;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificationService {

    private static final ZoneId SERVER_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final String READ_ALL_MESSAGE = "Đã đánh dấu tất cả thông báo là đã đọc.";

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    public NotificationService(NotificationRepository notificationRepository, UserRepository userRepository) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<NotificationListItemResponse> getMyNotifications(AuthenticatedUser currentUser, Integer limit, Boolean read) {
        User user = requireActiveUser(currentUser);
        List<Notification> notifications = notificationRepository.findByUserIdOrderByCreatedAtDesc(user.getId());

        var notificationStream = notifications.stream()
                .filter(notification -> read == null || Boolean.TRUE.equals(notification.getIsRead()) == read.booleanValue());

        if (limit != null) {
            notificationStream = notificationStream.limit(Math.max(limit, 0));
        }

        return notificationStream
                .map(NotificationListItemResponse::from)
                .toList();
    }

    @Transactional
    public NotificationReadResponse markAsRead(Long notificationId, AuthenticatedUser currentUser) {
        User user = requireActiveUser(currentUser);
        Notification notification = requireOwnedNotification(notificationId, user);

        if (!Boolean.TRUE.equals(notification.getIsRead())) {
            notification.setIsRead(true);
            notification.setReadAt(OffsetDateTime.now(SERVER_ZONE));
            notification = notificationRepository.save(notification);
        }

        return NotificationReadResponse.from(notification);
    }

    @Transactional
    public NotificationReadAllResponse markAllAsRead(AuthenticatedUser currentUser) {
        User user = requireActiveUser(currentUser);
        List<Notification> notifications = notificationRepository.findByUserIdOrderByCreatedAtDesc(user.getId());
        List<Notification> unreadNotifications = notifications.stream()
                .filter(notification -> !Boolean.TRUE.equals(notification.getIsRead()))
                .toList();

        if (!unreadNotifications.isEmpty()) {
            OffsetDateTime readAt = OffsetDateTime.now(SERVER_ZONE);
            unreadNotifications.forEach(notification -> {
                notification.setIsRead(true);
                notification.setReadAt(readAt);
            });
            notificationRepository.saveAll(unreadNotifications);
        }

        return new NotificationReadAllResponse(unreadNotifications.size(), READ_ALL_MESSAGE);
    }

    private User requireActiveUser(AuthenticatedUser currentUser) {
        if (currentUser == null) {
            throw unauthorized();
        }

        return userRepository.findByIdAndActiveTrue(currentUser.id())
                .orElseThrow(NotificationService::unauthorized);
    }

    private Notification requireOwnedNotification(Long notificationId, User user) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "NOT_FOUND",
                        "Không tìm thấy thông báo."
                ));

        if (notification.getUser() == null || !Objects.equals(notification.getUser().getId(), user.getId())) {
            throw new ApiException(
                    HttpStatus.FORBIDDEN,
                    "FORBIDDEN",
                    "Bạn không có quyền thực hiện thao tác này."
            );
        }

        return notification;
    }

    private static ApiException unauthorized() {
        return new ApiException(
                HttpStatus.UNAUTHORIZED,
                "UNAUTHORIZED",
                "Vui lòng đăng nhập."
        );
    }
}