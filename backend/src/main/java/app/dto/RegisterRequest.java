package app.dto;

public record RegisterRequest(
        String fullName,
        String studentCode,
        String className,
        String email,
        String phone,
        String password,
        String confirmPassword
) {
}
