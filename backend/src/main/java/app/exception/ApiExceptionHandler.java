package app.exception;

import app.dto.ApiErrorResponse;
import app.dto.ApiErrorResponse.ApiError;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class ApiExceptionHandler {

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<ApiErrorResponse> handleApiException(ApiException exception) {
        return ResponseEntity.status(exception.getStatus()).body(toError(
                exception.getCode(),
                exception.getMessage(),
                exception.getField()
        ));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiErrorResponse> handleInvalidJson() {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(toError(
                "VALIDATION_ERROR",
                "Dữ liệu không hợp lệ.",
                null
        ));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiErrorResponse> handleDataIntegrityViolation(DataIntegrityViolationException exception) {
        String message = mostSpecificMessage(exception);

        if (containsAny(message, "users_email", "email")) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(toError(
                    "EMAIL_ALREADY_USED",
                    "Email đã được sử dụng.",
                    "email"
            ));
        }

        if (containsAny(message, "users_student_code", "student_code")) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(toError(
                    "STUDENT_CODE_ALREADY_USED",
                    "Mã sinh viên đã tồn tại.",
                    "studentCode"
            ));
        }

        return ResponseEntity.status(HttpStatus.CONFLICT).body(toError(
                "DATA_CONFLICT",
                "Dữ liệu đã tồn tại hoặc không hợp lệ.",
                null
        ));
    }

    public static ApiErrorResponse toError(String code, String message, String field) {
        return new ApiErrorResponse(new ApiError(code, message, field));
    }

    private String mostSpecificMessage(DataIntegrityViolationException exception) {
        Throwable cause = exception.getMostSpecificCause();
        String message = cause == null ? exception.getMessage() : cause.getMessage();
        return message == null ? "" : message.toLowerCase();
    }

    private boolean containsAny(String value, String... needles) {
        for (String needle : needles) {
            if (value.contains(needle)) {
                return true;
            }
        }
        return false;
    }
}
