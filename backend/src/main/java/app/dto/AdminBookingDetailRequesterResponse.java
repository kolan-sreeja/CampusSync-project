package app.dto;

import app.entity.User;

public record AdminBookingDetailRequesterResponse(
        Long id,
        String fullName,
        String studentCode,
        String email
) {

    public static AdminBookingDetailRequesterResponse from(User user) {
        if (user == null) {
            return null;
        }

        return new AdminBookingDetailRequesterResponse(
                user.getId(),
                user.getFullName(),
                user.getStudentCode(),
                user.getEmail()
        );
    }
}