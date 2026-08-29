package app.service;

import app.dto.AdminBookingHistoryItemResponse;
import app.dto.AdminUserListItemResponse;
import app.entity.User;
import app.exception.ApiException;
import app.repository.BookingRepository.AdminUserBookingStatsProjection;
import app.repository.BookingRepository;
import app.repository.UserRepository;
import app.security.AuthenticatedUser;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminUserService {

    private static final String ADMIN_ROLE = "ADMIN";
    private static final ZoneId SERVER_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(
            "fullName",
            "studentCode",
            "className",
            "email",
            "active",
            "createdAt"
    );

    private final UserRepository userRepository;
    private final BookingRepository bookingRepository;

    public AdminUserService(UserRepository userRepository, BookingRepository bookingRepository) {
        this.userRepository = userRepository;
        this.bookingRepository = bookingRepository;
    }

    @Transactional(readOnly = true)
    public Page<AdminUserListItemResponse> getUsers(
            AuthenticatedUser currentUser,
            String keyword,
            Boolean active,
            String className,
            Integer page,
            Integer size,
            String sort,
            String sortDir
    ) {
        validateAdminRole(currentUser, "Bạn không có quyền xem danh sách người dùng.");

        Pageable pageable = buildPageable(page, size, sort, sortDir);
        String keywordPattern = toLikePattern(keyword);
        String normalizedClassName = normalizeSearchText(className);
        OffsetDateTime recentFrom = OffsetDateTime.now(SERVER_ZONE).minusDays(30);

        Page<User> users = userRepository.searchAdminUsers(keywordPattern, active, normalizedClassName, pageable);
        Map<Long, AdminUserBookingStatsProjection> statsByUserId = loadStatsByUserId(users.getContent(), recentFrom);

        return users.map(user -> buildUserResponse(user, statsByUserId.get(user.getId())));
    }

    @Transactional(readOnly = true)
    public List<AdminBookingHistoryItemResponse> getUserBookings(AuthenticatedUser currentUser, Long userId) {
        validateAdminRole(currentUser, "Bạn không có quyền xem lịch sử booking của người dùng.");

        if (userId == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "User id là bắt buộc.", "id");
        }

        if (!userRepository.existsById(userId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Không tìm thấy người dùng.");
        }

        return bookingRepository.findAdminBookingHistoryByRequesterId(userId).stream()
                .map(AdminBookingHistoryItemResponse::from)
                .toList();
    }

    private Map<Long, AdminUserBookingStatsProjection> loadStatsByUserId(List<User> users, OffsetDateTime recentFrom) {
        if (users.isEmpty()) {
            return Collections.emptyMap();
        }

        List<Long> userIds = users.stream().map(User::getId).toList();
        return bookingRepository.findAdminUserBookingStats(userIds, recentFrom).stream()
                .collect(Collectors.toMap(AdminUserBookingStatsProjection::getUserId, Function.identity()));
    }

    private AdminUserListItemResponse buildUserResponse(User user, AdminUserBookingStatsProjection stats) {
        return AdminUserListItemResponse.from(
                user,
                countOrZero(stats == null ? null : stats.getTotalBookingCount()),
                countOrZero(stats == null ? null : stats.getPendingBookingCount()),
                countOrZero(stats == null ? null : stats.getApprovedBookingCount()),
                countOrZero(stats == null ? null : stats.getRecentBookingCount()),
                stats == null ? null : stats.getLatestBookingAt()
        );
    }

    private long countOrZero(Long value) {
        return value == null ? 0 : value;
    }

    private Pageable buildPageable(Integer page, Integer size, String sort, String sortDir) {
        int pageNumber = page == null ? 0 : page;
        int pageSize = size == null ? 10 : size;
        String sortField = normalizeSortText(sort);
        sortField = sortField == null ? "fullName" : sortField;
        String directionText = normalizeSortText(sortDir);

        if (pageNumber < 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_PAGINATION", "page phải lớn hơn hoặc bằng 0.", "page");
        }

        if (pageSize <= 0 || pageSize > 100) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_PAGINATION", "size phải nằm trong khoảng 1-100.", "size");
        }

        if (!ALLOWED_SORT_FIELDS.contains(sortField)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_SORT", "Trường sort không hợp lệ.", "sort");
        }

        Sort.Direction direction = "desc".equalsIgnoreCase(directionText) ? Sort.Direction.DESC : Sort.Direction.ASC;
        return PageRequest.of(pageNumber, pageSize, Sort.by(direction, sortField));
    }

    private String toLikePattern(String value) {
        String normalized = normalizeSearchText(value);
        return normalized == null ? null : "%" + normalized + "%";
    }

    private String normalizeSearchText(String value) {
        if (value == null) {
            return null;
        }

        String trimmed = value.trim();
        if (trimmed.isEmpty()) {
            return null;
        }

        return trimmed.toLowerCase(Locale.ROOT);
    }

    private String normalizeSortText(String value) {
        if (value == null) {
            return null;
        }

        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private void validateAdminRole(AuthenticatedUser currentUser, String message) {
        if (currentUser == null || currentUser.role() == null || !ADMIN_ROLE.equalsIgnoreCase(currentUser.role())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", message);
        }
    }
}
