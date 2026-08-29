package app.service;

import app.dto.AuthResponse;
import app.dto.AuthSession;
import app.dto.AuthUserResponse;
import app.dto.LoginRequest;
import app.dto.RegisterRequest;
import app.dto.RegisterResponse;
import app.entity.Role;
import app.entity.User;
import app.exception.ApiException;
import app.repository.RoleRepository;
import app.repository.UserRepository;
import app.security.TokenClaims;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private static final String STUDENT_ROLE_CODE = "STUDENT";
    private static final int MIN_PASSWORD_LENGTH = 6;
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordService passwordService;
    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordService passwordService,
            JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordService = passwordService;
        this.jwtService = jwtService;
    }

    @Transactional(readOnly = true)
    public AuthSession login(LoginRequest request) {
        String email = normalizeEmail(request == null ? null : request.email());
        String password = required(
                request == null ? null : request.password(),
                "password",
                "Vui lòng nhập mật khẩu."
        );

        User user = userRepository.findByEmailIgnoreCaseAndActiveTrue(email)
                .orElseThrow(AuthService::invalidCredentials);
        if (!passwordService.verify(password, user.getPasswordHash())) {
            throw invalidCredentials();
        }

        return createSession(user);
    }

    @Transactional
    public RegisterResponse register(RegisterRequest request) {
        String fullName = required(request == null ? null : request.fullName(), "fullName", "Vui lòng nhập họ tên.");
        String studentCode = required(
                request == null ? null : request.studentCode(),
                "studentCode",
                "Vui lòng nhập mã sinh viên."
        );
        String email = normalizeEmail(request == null ? null : request.email());
        String password = validatePassword(request == null ? null : request.password());
        validateConfirmPassword(password, request == null ? null : request.confirmPassword());

        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "EMAIL_ALREADY_USED",
                    "Email đã được sử dụng.",
                    "email"
            );
        }

        if (userRepository.existsByStudentCodeIgnoreCase(studentCode)) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "STUDENT_CODE_ALREADY_USED",
                    "Mã sinh viên đã tồn tại.",
                    "studentCode"
            );
        }

        Role studentRole = roleRepository.findByCode(STUDENT_ROLE_CODE)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.INTERNAL_SERVER_ERROR,
                        "ROLE_NOT_FOUND",
                        "Không tìm thấy role sinh viên."
                ));
        User user = new User(
                studentRole,
                studentCode,
                optional(request.className()),
                fullName,
                email,
                passwordService.encode(password),
                optional(request.phone())
        );

        return RegisterResponse.from(userRepository.save(user));
    }

    @Transactional(readOnly = true)
    public AuthSession refresh(String refreshToken) {
        if (refreshToken == null || refreshToken.isBlank()) {
            throw unauthorized();
        }

        TokenClaims claims = jwtService.parseRefreshToken(refreshToken);
        User user = userRepository.findByIdAndActiveTrue(claims.userId())
                .orElseThrow(AuthService::unauthorized);
        return createSession(user);
    }

    private AuthSession createSession(User user) {
        String accessToken = jwtService.generateAccessToken(user);
        String refreshToken = jwtService.generateRefreshToken(user);
        AuthResponse response = new AuthResponse(
                accessToken,
                "Bearer",
                jwtService.getAccessTokenSeconds(),
                AuthUserResponse.from(user)
        );
        return new AuthSession(response, refreshToken);
    }

    private String required(String value, String field, String message) {
        if (value == null || value.isBlank()) {
            throw validation(message, field);
        }
        return value.trim();
    }

    private String optional(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private String normalizeEmail(String value) {
        String email = required(value, "email", "Vui lòng nhập email.").toLowerCase();
        if (!EMAIL_PATTERN.matcher(email).matches()) {
            throw validation("Email không đúng định dạng.", "email");
        }
        return email;
    }

    private String validatePassword(String value) {
        String password = required(value, "password", "Vui lòng nhập mật khẩu.");
        if (password.length() < MIN_PASSWORD_LENGTH) {
            throw validation("Mật khẩu phải có ít nhất 6 ký tự.", "password");
        }
        return password;
    }

    private void validateConfirmPassword(String password, String confirmPassword) {
        if (confirmPassword == null || !password.equals(confirmPassword)) {
            throw validation("Mật khẩu xác nhận không khớp.", "confirmPassword");
        }
    }

    private ApiException validation(String message, String field) {
        return new ApiException(
                HttpStatus.BAD_REQUEST,
                "VALIDATION_ERROR",
                message,
                field
        );
    }

    private static ApiException invalidCredentials() {
        return new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Email hoặc mật khẩu không đúng.");
    }

    private static ApiException unauthorized() {
        return new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Vui lòng đăng nhập.");
    }
}
