package app.service;

import app.dto.BookingCancelResponse;
import app.dto.BookingCreateResponse;
import app.dto.BookingDetailResponse;
import app.dto.BookingListItemResponse;
import app.dto.CancelBookingRequest;
import app.dto.CreateBookingRequest;
import app.entity.Booking;
import app.entity.BookingStatusHistory;
import app.entity.Notification;
import app.entity.Room;
import app.entity.User;
import app.exception.ApiException;
import app.repository.BookingRepository;
import app.repository.BookingStatusHistoryRepository;
import app.repository.NotificationRepository;
import app.repository.RoomRepository;
import app.repository.UserRepository;
import app.security.AuthenticatedUser;
import java.time.DayOfWeek;
import java.time.Duration;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.temporal.TemporalAdjusters;
import java.util.List;
import java.util.Objects;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BookingService {

    private static final String STUDENT_ROLE = "STUDENT";
    private static final String BOOKABLE_STATUS_AVAILABLE = "AVAILABLE";
    private static final String BOOKING_STATUS_PENDING = "PENDING";
    private static final List<String> ACTIVE_BOOKING_STATUSES = List.of("PENDING", "APPROVED");
    private static final ZoneId SERVER_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final Duration MAX_BOOKING_DURATION = Duration.ofHours(4);

    private final BookingRepository bookingRepository;
    private final BookingStatusHistoryRepository bookingStatusHistoryRepository;
    private final NotificationRepository notificationRepository;
    private final RoomRepository roomRepository;
    private final UserRepository userRepository;

    public BookingService(
            BookingRepository bookingRepository,
            BookingStatusHistoryRepository bookingStatusHistoryRepository,
            NotificationRepository notificationRepository,
            RoomRepository roomRepository,
            UserRepository userRepository
    ) {
        this.bookingRepository = bookingRepository;
        this.bookingStatusHistoryRepository = bookingStatusHistoryRepository;
        this.notificationRepository = notificationRepository;
        this.roomRepository = roomRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public BookingCreateResponse createBooking(CreateBookingRequest request, AuthenticatedUser currentUser) {
        validateStudentRole(currentUser);
        User requester = requireRequester(currentUser);

        Long roomId = requiredRoomId(request == null ? null : request.roomId());
        String bookingFor = requiredBookingFor(request == null ? null : request.bookingFor());
        String groupName = normalizeGroupName(request == null ? null : request.groupName());
        Integer attendeeCount = requiredPositiveInteger(
                request == null ? null : request.attendeeCount(),
                "attendeeCount",
                "Vui lòng nhập số người tham gia."
        );
        String title = requiredText(request == null ? null : request.title(), "title", "Vui lòng nhập tiêu đề.");
        String purpose = requiredText(request == null ? null : request.purpose(), "purpose", "Vui lòng nhập mục đích sử dụng.");
        OffsetDateTime startTime = requiredDateTime(request == null ? null : request.startTime(), "startTime", "Vui lòng nhập giờ bắt đầu.");
        OffsetDateTime endTime = requiredDateTime(request == null ? null : request.endTime(), "endTime", "Vui lòng nhập giờ kết thúc.");

        validateGroupName(bookingFor, groupName);
        validateTimeRange(startTime, endTime);

        Room room = roomRepository.findById(roomId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "NOT_FOUND",
                        "Không tìm thấy phòng."
                ));
        validateRoomBookable(room);
        validateCapacity(attendeeCount, room.getCapacity());
        validateWeeklyQuota(requester.getId(), startTime);

        Room latestRoom = roomRepository.findById(roomId)
            .orElseThrow(() -> new ApiException(
                HttpStatus.NOT_FOUND,
                "NOT_FOUND",
                "Không tìm thấy phòng."
            ));
        validateRoomBookable(latestRoom);
        validateCapacity(attendeeCount, latestRoom.getCapacity());

        Booking booking = new Booking();
        booking.setRequester(requester);
        booking.setRoom(latestRoom);
        booking.setBookingFor(bookingFor);
        booking.setGroupName(groupName);
        booking.setAttendeeCount(attendeeCount);
        booking.setTitle(title);
        booking.setPurpose(purpose);
        booking.setStartTime(startTime);
        booking.setEndTime(endTime);
        booking.setStatus(BOOKING_STATUS_PENDING);
        booking.setBookingCode(generateBookingCode());

        Booking savedBooking = bookingRepository.save(booking);
        bookingStatusHistoryRepository.save(new BookingStatusHistory(
                savedBooking,
                null,
                BOOKING_STATUS_PENDING,
                requester,
                null
        ));

        return BookingCreateResponse.from(savedBooking);
    }

        @Transactional(readOnly = true)
        public List<BookingListItemResponse> getMyBookings(
            AuthenticatedUser currentUser,
            String status,
            OffsetDateTime from,
            OffsetDateTime to,
            String keyword,
            Boolean upcoming
        ) {
        validateStudentRole(currentUser);
        User requester = requireRequester(currentUser);
        OffsetDateTime currentTime = OffsetDateTime.now(SERVER_ZONE);
        String normalizedStatus = normalizeText(status);
        String normalizedKeyword = normalizeText(keyword);

        return bookingRepository.findByRequesterIdOrderByCreatedAtDesc(requester.getId()).stream()
            .filter(booking -> matchesStatus(booking, normalizedStatus))
            .filter(booking -> matchesFrom(booking, from))
            .filter(booking -> matchesTo(booking, to))
            .filter(booking -> matchesUpcoming(booking, upcoming, currentTime))
            .filter(booking -> matchesKeyword(booking, normalizedKeyword))
            .map(BookingListItemResponse::from)
            .toList();
        }

        @Transactional(readOnly = true)
        public BookingDetailResponse getMyBookingDetail(Long bookingId, AuthenticatedUser currentUser) {
        validateStudentRole(currentUser);
        User requester = requireRequester(currentUser);

        Booking booking = bookingRepository.findById(bookingId)
            .orElseThrow(() -> new ApiException(
                HttpStatus.NOT_FOUND,
                "NOT_FOUND",
                "Không tìm thấy booking."
            ));

        if (booking.getRequester() == null || !Objects.equals(booking.getRequester().getId(), requester.getId())) {
            throw new ApiException(
                HttpStatus.FORBIDDEN,
                "FORBIDDEN",
                "Bạn không có quyền xem booking này."
            );
        }

        List<BookingStatusHistory> histories = bookingStatusHistoryRepository.findByBookingIdOrderByCreatedAtAsc(booking.getId());
        return BookingDetailResponse.from(booking, histories);
        }

        @Transactional
        public BookingCancelResponse cancelBooking(Long bookingId, CancelBookingRequest request, AuthenticatedUser currentUser) {
        validateStudentRole(currentUser, "Bạn không có quyền hủy booking.");
        User requester = requireRequester(currentUser);
        String reason = requiredText(request == null ? null : request.reason(), "reason", "Vui lòng nhập lý do hủy.");

        Booking booking = bookingRepository.findById(bookingId)
            .orElseThrow(() -> new ApiException(
                HttpStatus.NOT_FOUND,
                "NOT_FOUND",
                "Không tìm thấy booking."
            ));

        validateOwnBooking(booking, requester);
        validateCanCancel(booking);

        String previousStatus = booking.getStatus();
        booking.setStatus("CANCELLED");
        booking.setCancelledBy(requester);
        booking.setCancelledAt(OffsetDateTime.now(SERVER_ZONE));
        booking.setCancellationReason(reason);

        Booking savedBooking = bookingRepository.save(booking);
        bookingStatusHistoryRepository.save(new BookingStatusHistory(
            savedBooking,
            previousStatus,
            "CANCELLED",
            requester,
            reason
        ));
        notificationRepository.save(new Notification(
            requester,
            savedBooking,
            "Yêu cầu đặt phòng đã được hủy",
            String.format("Yêu cầu đặt phòng %s đã được hủy.", savedBooking.getBookingCode())
        ));

        return BookingCancelResponse.from(savedBooking);
        }

    private User requireRequester(AuthenticatedUser currentUser) {
        return userRepository.findByIdAndActiveTrue(currentUser.id())
                .orElseThrow(BookingService::unauthorized);
    }

    private void validateStudentRole(AuthenticatedUser currentUser) {
        validateStudentRole(currentUser, "Bạn không có quyền tạo yêu cầu đặt phòng.");
    }

    private void validateStudentRole(AuthenticatedUser currentUser, String message) {
        if (currentUser == null || currentUser.role() == null || !STUDENT_ROLE.equalsIgnoreCase(currentUser.role())) {
            throw new ApiException(
                    HttpStatus.FORBIDDEN,
                    "FORBIDDEN",
                    message
            );
        }
    }

    private void validateOwnBooking(Booking booking, User requester) {
        if (booking.getRequester() == null || !Objects.equals(booking.getRequester().getId(), requester.getId())) {
            throw new ApiException(
                    HttpStatus.FORBIDDEN,
                    "FORBIDDEN",
                    "Bạn chỉ có thể hủy booking của mình."
            );
        }
    }

    private void validateCanCancel(Booking booking) {
        if (booking.getStartTime() == null || !booking.getStartTime().isAfter(OffsetDateTime.now(SERVER_ZONE))) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "BOOKING_ALREADY_STARTED",
                    "Booking đã bắt đầu, không thể hủy."
            );
        }

        if (!"PENDING".equalsIgnoreCase(booking.getStatus()) && !"APPROVED".equalsIgnoreCase(booking.getStatus())) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "INVALID_BOOKING_STATUS",
                    "Chỉ có thể hủy booking đang chờ duyệt hoặc đã duyệt."
            );
        }
    }

    private String generateBookingCode() {
        String prefix = String.format("BK-%d-", ZonedDateTime.now(SERVER_ZONE).getYear());
        int nextSequence = bookingRepository.findTopByBookingCodeStartingWithOrderByBookingCodeDesc(prefix)
                .map(Booking::getBookingCode)
                .map(BookingService::extractSequence)
                .map(sequence -> sequence + 1)
                .orElse(1);
        return prefix + String.format("%03d", nextSequence);
    }

    private static int extractSequence(String bookingCode) {
        if (bookingCode == null || bookingCode.length() < 3) {
            return 0;
        }
        return Integer.parseInt(bookingCode.substring(bookingCode.length() - 3));
    }

    private void validateWeeklyQuota(Long requesterId, OffsetDateTime startTime) {
        ZonedDateTime bookingStart = startTime.atZoneSameInstant(SERVER_ZONE);
        LocalDate targetDate = bookingStart.toLocalDate();
        LocalDate weekStartDate = targetDate.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        ZonedDateTime weekStart = weekStartDate.atStartOfDay(SERVER_ZONE);
        ZonedDateTime weekEnd = weekStart.plusWeeks(1);

        long activeBookingCount = bookingRepository.countByRequesterIdAndStatusInAndStartTimeGreaterThanEqualAndStartTimeLessThan(
                requesterId,
                ACTIVE_BOOKING_STATUSES,
                weekStart.toOffsetDateTime(),
                weekEnd.toOffsetDateTime()
        );

        if (activeBookingCount >= 3) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "BOOKING_WEEK_LIMIT_REACHED",
                    "Bạn đã có tối đa 3 booking chờ duyệt hoặc đã duyệt trong tuần này."
            );
        }
    }

    private void validateRoomBookable(Room room) {
        if (!Objects.equals(room.getStatus(), BOOKABLE_STATUS_AVAILABLE)) {
            if ("MAINTENANCE".equalsIgnoreCase(room.getStatus())) {
                throw new ApiException(
                        HttpStatus.BAD_REQUEST,
                        "ROOM_UNAVAILABLE",
                        "Phòng đang bảo trì, không thể đặt."
                );
            }

            if ("INACTIVE".equalsIgnoreCase(room.getStatus())) {
                throw new ApiException(
                        HttpStatus.BAD_REQUEST,
                        "ROOM_UNAVAILABLE",
                        "Phòng đã ngưng sử dụng, không thể đặt."
                );
            }

            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "ROOM_UNAVAILABLE",
                    "Phòng không thể đặt ở trạng thái hiện tại."
            );
        }
    }

    private void validateCapacity(Integer attendeeCount, Integer capacity) {
        if (attendeeCount != null && capacity != null && attendeeCount > capacity) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "CAPACITY_EXCEEDED",
                    "Số người tham gia vượt quá sức chứa của phòng.",
                    "attendeeCount"
            );
        }
    }

    private void validateTimeRange(OffsetDateTime startTime, OffsetDateTime endTime) {
        OffsetDateTime now = OffsetDateTime.now(SERVER_ZONE);

        if (!startTime.isAfter(now)) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "INVALID_START_TIME",
                    "Chỉ có thể đặt phòng cho thời gian trong tương lai.",
                    "startTime"
            );
        }

        if (!endTime.isAfter(startTime)) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "INVALID_TIME_RANGE",
                    "Giờ kết thúc phải sau giờ bắt đầu.",
                    "endTime"
            );
        }

        if (Duration.between(startTime, endTime).compareTo(MAX_BOOKING_DURATION) > 0) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "BOOKING_DURATION_EXCEEDED",
                    "Mỗi lượt đặt phòng không được quá 4 giờ.",
                    "endTime"
            );
        }
    }

    private String requiredBookingFor(String value) {
        String bookingFor = requiredText(value, "bookingFor", "Vui lòng chọn loại đặt phòng.");
        return switch (bookingFor.toUpperCase()) {
            case "INDIVIDUAL", "STUDY_GROUP", "CLUB" -> bookingFor.toUpperCase();
            default -> throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "INVALID_BOOKING_FOR",
                    "Loại đặt phòng không hợp lệ.",
                    "bookingFor"
            );
        };
    }

    private String normalizeGroupName(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private void validateGroupName(String bookingFor, String groupName) {
        if (("STUDY_GROUP".equals(bookingFor) || "CLUB".equals(bookingFor)) && groupName == null) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "VALIDATION_ERROR",
                    "Vui lòng nhập tên nhóm hoặc câu lạc bộ.",
                    "groupName"
            );
        }
    }

    private String requiredText(String value, String field, String message) {
        if (value == null || value.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", message, field);
        }
        return value.trim();
    }

    private Long requiredRoomId(Long value) {
        if (value == null) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "VALIDATION_ERROR",
                    "Vui lòng chọn phòng.",
                    "roomId"
            );
        }
        return value;
    }

    private Integer requiredPositiveInteger(Integer value, String field, String message) {
        if (value == null || value <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", message, field);
        }
        return value;
    }

    private OffsetDateTime requiredDateTime(OffsetDateTime value, String field, String message) {
        if (value == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", message, field);
        }
        return value;
    }

    private boolean matchesStatus(Booking booking, String status) {
        if (status == null) {
            return true;
        }
        return status.equalsIgnoreCase(booking.getStatus());
    }

    private boolean matchesFrom(Booking booking, OffsetDateTime from) {
        if (from == null) {
            return true;
        }
        return !booking.getStartTime().isBefore(from);
    }

    private boolean matchesTo(Booking booking, OffsetDateTime to) {
        if (to == null) {
            return true;
        }
        return !booking.getStartTime().isAfter(to);
    }

    private boolean matchesUpcoming(Booking booking, Boolean upcoming, OffsetDateTime currentTime) {
        if (upcoming == null || !upcoming) {
            return true;
        }
        return booking.getStartTime().isAfter(currentTime);
    }

    private boolean matchesKeyword(Booking booking, String keyword) {
        if (keyword == null) {
            return true;
        }

        return containsIgnoreCase(booking.getBookingCode(), keyword)
                || containsIgnoreCase(booking.getTitle(), keyword)
                || (booking.getRoom() != null && containsIgnoreCase(booking.getRoom().getCode(), keyword));
    }

    private boolean containsIgnoreCase(String value, String keyword) {
        return value != null && value.toLowerCase(Locale.ROOT).contains(keyword.toLowerCase(Locale.ROOT));
    }

    private String normalizeText(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private static ApiException unauthorized() {
        return new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Vui lòng đăng nhập.");
    }
}