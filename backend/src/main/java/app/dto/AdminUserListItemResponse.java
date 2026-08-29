package app.dto;

import app.entity.User;
import java.time.OffsetDateTime;

public record AdminUserListItemResponse(
        Long id,
        String fullName,
        String studentCode,
        String className,
        String email,
        String phone,
        String role,
        Boolean active,
        long totalBookingCount,
        long pendingBookingCount,
        long approvedBookingCount,
        long recentBookingCount,
        OffsetDateTime latestBookingAt
) {

    public static AdminUserListItemResponse from(
            User user,
            long totalBookingCount,
            long pendingBookingCount,
            long approvedBookingCount,
            long recentBookingCount,
            OffsetDateTime latestBookingAt
    ) {
        return new AdminUserListItemResponse(
                user.getId(),
                user.getFullName(),
                user.getStudentCode(),
                user.getClassName(),
                user.getEmail(),
                user.getPhone(),
                user.getRole() == null ? null : user.getRole().getCode(),
                Boolean.TRUE.equals(user.getActive()),
                totalBookingCount,
                pendingBookingCount,
                approvedBookingCount,
                recentBookingCount,
                latestBookingAt
        );
    }
}
