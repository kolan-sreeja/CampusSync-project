package app.dto;

import app.entity.User;

public record RegisterResponse(
        Long id,
        String fullName,
        String studentCode,
        String className,
        String email,
        String role
) {

    public static RegisterResponse from(User user) {
        return new RegisterResponse(
                user.getId(),
                user.getFullName(),
                user.getStudentCode(),
                user.getClassName(),
                user.getEmail(),
                user.getRole().getCode()
        );
    }
}
