package app.service;

import app.dto.AdminBookingApproveResponse;
import app.dto.AdminBookingDashboardConflictAlertResponse;
import app.dto.AdminBookingDashboardMaintenanceRoomResponse;
import app.dto.AdminBookingDashboardPendingItemResponse;
import app.dto.AdminBookingDashboardResponse;
import app.dto.AdminBookingDashboardTodayItemResponse;
import app.dto.AdminBookingDetailConflictItemResponse;
import app.dto.AdminBookingDetailRequesterResponse;
import app.dto.AdminBookingDetailResponse;
import app.dto.AdminBookingDetailRoomResponse;
import app.dto.AdminBookingHistoryItemResponse;
import app.dto.AdminBookingRejectResponse;
import app.dto.AdminPendingBookingItemResponse;
import app.dto.AdminRejectBookingRequest;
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
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminBookingService {

    private static final String ADMIN_ROLE = "ADMIN";
    private static final String PENDING_STATUS = "PENDING";
    private static final String APPROVED_STATUS = "APPROVED";
    private static final String REJECTED_STATUS = "REJECTED";
    private static final String AVAILABLE_ROOM_STATUS = "AVAILABLE";
    private static final String MAINTENANCE_ROOM_STATUS = "MAINTENANCE";
    private static final ZoneId SERVER_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final BookingRepository bookingRepository;
    private final BookingStatusHistoryRepository bookingStatusHistoryRepository;
    private final NotificationRepository notificationRepository;
    private final RoomRepository roomRepository;
    private final UserRepository userRepository;

    public AdminBookingService(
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

    @Transactional(readOnly = true)
    public AdminBookingDashboardResponse getDashboard(AuthenticatedUser currentUser) {
        validateAdminRole(currentUser, "Bạn không có quyền thực hiện thao tác này.");

        LocalDate today = LocalDate.now(SERVER_ZONE);
        OffsetDateTime dayStart = today.atStartOfDay(SERVER_ZONE).toOffsetDateTime();
        OffsetDateTime dayEnd = today.plusDays(1).atStartOfDay(SERVER_ZONE).toOffsetDateTime();

        List<Booking> pendingBookings = bookingRepository.findAllByStatusOrderByCreatedAtDescWithRequesterAndRoom(PENDING_STATUS);
        List<Booking> todayBookings = bookingRepository.findAllByStartTimeGreaterThanEqualAndStartTimeLessThanWithRequesterAndRoom(dayStart, dayEnd);

        return new AdminBookingDashboardResponse(
                bookingRepository.countByStatus(PENDING_STATUS),
                roomRepository.countByStatus(AVAILABLE_ROOM_STATUS),
                roomRepository.countByStatus(MAINTENANCE_ROOM_STATUS),
                bookingRepository.countByStatusAndStartTimeGreaterThanEqualAndStartTimeLessThan(APPROVED_STATUS, dayStart, dayEnd),
                roomRepository.findByStatusOrderByCodeAsc(MAINTENANCE_ROOM_STATUS).stream()
                        .map(AdminBookingDashboardMaintenanceRoomResponse::from)
                        .toList(),
                buildConflictAlerts(pendingBookings),
                pendingBookings.stream()
                        .map(AdminBookingDashboardPendingItemResponse::from)
                        .toList(),
                todayBookings.stream()
                        .map(AdminBookingDashboardTodayItemResponse::from)
                        .toList()
        );
    }

    @Transactional(readOnly = true)
    public List<AdminPendingBookingItemResponse> getPendingBookings(
            AuthenticatedUser currentUser,
            LocalDate date,
            Long roomId,
            Long roomTypeId,
            String requesterKeyword,
            String bookingFor,
            Boolean hasConflict
    ) {
        validateAdminRole(currentUser, "Bạn không có quyền thực hiện thao tác này.");

        String normalizedRequesterKeyword = normalizeText(requesterKeyword);
        String normalizedBookingFor = normalizeText(bookingFor);

        return bookingRepository.findAllByStatusOrderByCreatedAtDescWithRequesterAndRoom(PENDING_STATUS).stream()
                .filter(booking -> matchesDate(booking, date))
                .filter(booking -> matchesRoomId(booking, roomId))
                .filter(booking -> matchesRoomTypeId(booking, roomTypeId))
                .filter(booking -> matchesRequesterKeyword(booking, normalizedRequesterKeyword))
                .filter(booking -> matchesBookingFor(booking, normalizedBookingFor))
                .filter(booking -> matchesConflictFilter(booking, hasConflict))
                .map(booking -> AdminPendingBookingItemResponse.from(booking, hasConflict(booking)))
                .toList();
    }

    @Transactional(readOnly = true)
    public AdminBookingDetailResponse getBookingDetail(Long id, AuthenticatedUser currentUser) {
        validateAdminRole(currentUser, "Bạn không có quyền thực hiện thao tác này.");

        Booking booking = bookingRepository.findByIdWithRequesterAndRoom(id)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "NOT_FOUND",
                        "Không tìm thấy booking."
                ));

        List<AdminBookingDetailConflictItemResponse> conflicts = bookingRepository
                .findApprovedConflictsByRoomIdAndRange(booking.getRoom().getId(), booking.getStartTime(), booking.getEndTime())
                .stream()
                .map(AdminBookingDetailConflictItemResponse::from)
                .toList();

        return new AdminBookingDetailResponse(
                booking.getId(),
                booking.getBookingCode(),
                AdminBookingDetailRequesterResponse.from(booking.getRequester()),
                AdminBookingDetailRoomResponse.from(booking.getRoom()),
                booking.getBookingFor(),
                booking.getGroupName(),
                booking.getAttendeeCount(),
                booking.getTitle(),
                booking.getPurpose(),
                booking.getStartTime(),
                booking.getEndTime(),
                booking.getStatus(),
                conflicts
        );
    }

    @Transactional
    public AdminBookingApproveResponse approveBooking(Long id, AuthenticatedUser currentUser) {
        validateAdminRole(currentUser, "Bạn không có quyền duyệt yêu cầu này.");

        User decidedBy = requireActiveUser(currentUser);
        Booking booking = bookingRepository.findByIdWithRequesterAndRoom(id)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "NOT_FOUND",
                        "Không tìm thấy booking."
                ));

        validatePendingBooking(booking, "Chỉ có thể duyệt booking đang chờ duyệt.");
        validateRoomBookableForApproval(booking.getRoom());
        validateNoConflictAtApproval(booking);

        String previousStatus = booking.getStatus();
        OffsetDateTime decidedAt = OffsetDateTime.now(SERVER_ZONE);
        booking.setStatus(APPROVED_STATUS);
        booking.setDecidedBy(decidedBy);
        booking.setDecidedAt(decidedAt);
        booking.setRejectionReason(null);

        Booking savedBooking = bookingRepository.save(booking);
        bookingStatusHistoryRepository.save(new BookingStatusHistory(
                savedBooking,
                previousStatus,
                APPROVED_STATUS,
                decidedBy,
                null
        ));
        notificationRepository.save(new Notification(
                savedBooking.getRequester(),
                savedBooking,
                "Yêu cầu đặt phòng đã được duyệt",
                String.format("Yêu cầu đặt phòng %s đã được duyệt.", savedBooking.getBookingCode())
        ));

        return AdminBookingApproveResponse.from(savedBooking);
    }

    @Transactional
    public AdminBookingRejectResponse rejectBooking(Long id, AdminRejectBookingRequest request, AuthenticatedUser currentUser) {
        validateAdminRole(currentUser, "Bạn không có quyền từ chối yêu cầu này.");

        User decidedBy = requireActiveUser(currentUser);
        String reason = requiredRejectReason(request == null ? null : request.reason());

        Booking booking = bookingRepository.findByIdWithRequesterAndRoom(id)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "NOT_FOUND",
                        "Không tìm thấy booking."
                ));

        validatePendingBooking(booking, "Chỉ có thể từ chối booking đang chờ duyệt.");

        String previousStatus = booking.getStatus();
        OffsetDateTime decidedAt = OffsetDateTime.now(SERVER_ZONE);
        booking.setStatus(REJECTED_STATUS);
        booking.setDecidedBy(decidedBy);
        booking.setDecidedAt(decidedAt);
        booking.setRejectionReason(reason);

        Booking savedBooking = bookingRepository.save(booking);
        bookingStatusHistoryRepository.save(new BookingStatusHistory(
                savedBooking,
                previousStatus,
                REJECTED_STATUS,
                decidedBy,
                reason
        ));
        notificationRepository.save(new Notification(
                savedBooking.getRequester(),
                savedBooking,
                "Yêu cầu đặt phòng đã bị từ chối",
                String.format("Yêu cầu đặt phòng %s đã bị từ chối. Lý do: %s", savedBooking.getBookingCode(), reason)
        ));

        return AdminBookingRejectResponse.from(savedBooking);
    }

    @Transactional(readOnly = true)
    public List<AdminBookingHistoryItemResponse> getBookingHistory(
            AuthenticatedUser currentUser,
            String status,
            LocalDate from,
            LocalDate to,
            Long roomId,
            String requesterKeyword,
            String bookingFor
    ) {
        validateAdminRole(currentUser, "Bạn không có quyền thực hiện thao tác này.");

        String normalizedStatus = normalizeText(status);
        String normalizedRequesterKeyword = normalizeText(requesterKeyword);
        String normalizedBookingFor = normalizeText(bookingFor);

        OffsetDateTime fromTime = from == null ? null : from.atStartOfDay(SERVER_ZONE).toOffsetDateTime();
        OffsetDateTime toTime = to == null ? null : to.plusDays(1).atStartOfDay(SERVER_ZONE).toOffsetDateTime();

        return bookingRepository.findAdminBookingHistory().stream()
            .filter(booking -> matchesStatus(booking, normalizedStatus))
            .filter(booking -> matchesDateFrom(booking, fromTime))
            .filter(booking -> matchesDateTo(booking, toTime))
            .filter(booking -> matchesRoomId(booking, roomId))
            .filter(booking -> matchesBookingFor(booking, normalizedBookingFor))
            .filter(booking -> matchesRequesterKeyword(booking, normalizedRequesterKeyword))
                .map(AdminBookingHistoryItemResponse::from)
                .toList();
    }

    private List<AdminBookingDashboardConflictAlertResponse> buildConflictAlerts(List<Booking> pendingBookings) {
        Map<String, String> alertsByRoomCode = new LinkedHashMap<>();

        for (Booking booking : pendingBookings) {
            if (!hasConflict(booking) || booking.getRoom() == null) {
                continue;
            }

            String roomCode = booking.getRoom().getCode();
            alertsByRoomCode.putIfAbsent(
                    roomCode,
                    String.format("Phát hiện booking chờ duyệt trùng thời gian tại %s.", roomCode)
            );
        }

        return alertsByRoomCode.entrySet().stream()
                .map(entry -> new AdminBookingDashboardConflictAlertResponse(entry.getKey(), entry.getValue()))
                .toList();
    }

    private boolean hasConflict(Booking booking) {
        if (booking == null || booking.getRoom() == null || booking.getStartTime() == null || booking.getEndTime() == null) {
            return false;
        }

        return !bookingRepository.findApprovedConflictsByRoomIdAndRange(
                booking.getRoom().getId(),
                booking.getStartTime(),
                booking.getEndTime()
        ).isEmpty();
    }

    private boolean matchesDate(Booking booking, LocalDate date) {
        if (date == null || booking == null || booking.getStartTime() == null) {
            return true;
        }

        return booking.getStartTime().atZoneSameInstant(SERVER_ZONE).toLocalDate().equals(date);
    }

    private boolean matchesStatus(Booking booking, String status) {
        if (status == null || status.isBlank()) {
            return true;
        }

        return booking != null && booking.getStatus() != null && booking.getStatus().equalsIgnoreCase(status);
    }

    private boolean matchesDateFrom(Booking booking, OffsetDateTime fromTime) {
        if (fromTime == null || booking == null || booking.getStartTime() == null) {
            return true;
        }

        return !booking.getStartTime().isBefore(fromTime);
    }

    private boolean matchesDateTo(Booking booking, OffsetDateTime toTime) {
        if (toTime == null || booking == null || booking.getStartTime() == null) {
            return true;
        }

        return booking.getStartTime().isBefore(toTime);
    }

    private boolean matchesRoomId(Booking booking, Long roomId) {
        if (roomId == null) {
            return true;
        }

        return booking != null && booking.getRoom() != null && Objects.equals(booking.getRoom().getId(), roomId);
    }

    private boolean matchesRoomTypeId(Booking booking, Long roomTypeId) {
        if (roomTypeId == null) {
            return true;
        }

        return booking != null
                && booking.getRoom() != null
                && booking.getRoom().getRoomType() != null
                && Objects.equals(booking.getRoom().getRoomType().getId(), roomTypeId);
    }

    private boolean matchesRequesterKeyword(Booking booking, String keyword) {
        if (keyword == null || keyword.isBlank()) {
            return true;
        }

        if (booking == null || booking.getRequester() == null) {
            return false;
        }

        return containsIgnoreCase(booking.getRequester().getFullName(), keyword)
                || containsIgnoreCase(booking.getRequester().getStudentCode(), keyword)
                || containsIgnoreCase(booking.getRequester().getEmail(), keyword);
    }

    private boolean matchesBookingFor(Booking booking, String bookingFor) {
        if (bookingFor == null || bookingFor.isBlank()) {
            return true;
        }

        return booking != null && booking.getBookingFor() != null && booking.getBookingFor().equalsIgnoreCase(bookingFor);
    }

    private boolean matchesConflictFilter(Booking booking, Boolean hasConflict) {
        if (hasConflict == null) {
            return true;
        }

        return hasConflict.equals(hasConflict(booking));
    }

    private boolean containsIgnoreCase(String value, String keyword) {
        if (value == null || keyword == null) {
            return false;
        }

        return value.toLowerCase(Locale.ROOT).contains(keyword.toLowerCase(Locale.ROOT));
    }

    private String normalizeText(String value) {
        if (value == null) {
            return null;
        }

        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private Booking validatePendingBooking(Booking booking, String message) {
        if (booking == null || booking.getStatus() == null || !PENDING_STATUS.equalsIgnoreCase(booking.getStatus())) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "INVALID_BOOKING_STATUS",
                    message
            );
        }

        return booking;
    }

    private void validateRoomBookableForApproval(Room room) {
        if (room == null) {
            throw new ApiException(
                    HttpStatus.NOT_FOUND,
                    "NOT_FOUND",
                    "Không tìm thấy phòng."
            );
        }

        if (!Objects.equals(room.getStatus(), AVAILABLE_ROOM_STATUS)) {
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

    private void validateNoConflictAtApproval(Booking booking) {
        if (booking.getRoom() == null || booking.getStartTime() == null || booking.getEndTime() == null) {
            return;
        }

        boolean hasConflict = !bookingRepository.findApprovedConflictsByRoomIdAndRange(
                booking.getRoom().getId(),
                booking.getStartTime(),
                booking.getEndTime()
        ).isEmpty();

        if (hasConflict) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "BOOKING_CONFLICT",
                    "Không thể duyệt vì vừa phát sinh booking trùng lịch."
            );
        }
    }

    private String requiredRejectReason(String value) {
        if (value == null) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "VALIDATION_ERROR",
                    "Vui lòng nhập lý do từ chối.",
                    "reason"
            );
        }

        String trimmed = value.trim();
        if (trimmed.isEmpty()) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "VALIDATION_ERROR",
                    "Vui lòng nhập lý do từ chối.",
                    "reason"
            );
        }

        return trimmed;
    }

    private User requireActiveUser(AuthenticatedUser currentUser) {
        if (currentUser == null) {
            throw unauthorized();
        }

        return userRepository.findByIdAndActiveTrue(currentUser.id())
                .orElseThrow(AdminBookingService::unauthorized);
    }

    private void validateAdminRole(AuthenticatedUser currentUser, String message) {
        if (currentUser == null || currentUser.role() == null || !ADMIN_ROLE.equalsIgnoreCase(currentUser.role())) {
            throw new ApiException(
                    HttpStatus.FORBIDDEN,
                    "FORBIDDEN",
                    message
            );
        }
    }

    private static ApiException unauthorized() {
        return new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Vui lòng đăng nhập.");
    }
}