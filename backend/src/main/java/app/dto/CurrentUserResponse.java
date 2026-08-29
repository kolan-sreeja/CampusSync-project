package app.dto;

import app.entity.User;

public record CurrentUserResponse(
        Long id,
        String fullName,
        String studentCode,
        String className,
        String email,
        String phone,
        String role,
        Boolean active
) {

    public static CurrentUserResponse from(User user) {
        return new CurrentUserResponse(
                user.getId(),
                user.getFullName(),
                user.getStudentCode(),
                user.getClassName(),
                user.getEmail(),
                user.getPhone(),
                user.getRole().getCode(),
                user.getActive()
        );
    }
}
