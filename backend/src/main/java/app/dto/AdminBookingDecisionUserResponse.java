package app.dto;

import app.entity.User;

public record AdminBookingDecisionUserResponse(
        Long id,
        String fullName
) {

    public static AdminBookingDecisionUserResponse from(User user) {
        if (user == null) {
            return null;
        }

        return new AdminBookingDecisionUserResponse(
                user.getId(),
                user.getFullName()
        );
    }
}