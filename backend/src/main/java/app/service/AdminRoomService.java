package app.service;

import app.dto.AdminRoomListQuery;
import app.dto.AdminRoomStatusUpdateRequest;
import app.dto.AdminRoomUpsertRequest;
import app.dto.RoomResponse;
import app.dto.RoomScheduleItemResponse;
import app.entity.Room;
import app.entity.RoomType;
import app.exception.ApiException;
import app.repository.BookingRepository;
import app.repository.RoomRepository;
import app.repository.RoomTypeRepository;
import app.security.AuthenticatedUser;
import java.time.OffsetDateTime;
import java.util.Locale;
import java.util.Set;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminRoomService {

    private static final String ADMIN_ROLE = "ADMIN";
    private static final String AVAILABLE_STATUS = "AVAILABLE";
    private static final String MAINTENANCE_STATUS = "MAINTENANCE";
    private static final String INACTIVE_STATUS = "INACTIVE";
    private static final Set<String> ALLOWED_ROOM_STATUSES = Set.of(
            AVAILABLE_STATUS,
            MAINTENANCE_STATUS,
            INACTIVE_STATUS
    );
    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(
            "name",
            "capacity",
            "createdAt",
            "code",
            "status"
    );

    private final RoomRepository roomRepository;
    private final RoomTypeRepository roomTypeRepository;
    private final BookingRepository bookingRepository;

    public AdminRoomService(
            RoomRepository roomRepository,
            RoomTypeRepository roomTypeRepository,
            BookingRepository bookingRepository
    ) {
        this.roomRepository = roomRepository;
        this.roomTypeRepository = roomTypeRepository;
        this.bookingRepository = bookingRepository;
    }

    @Transactional(readOnly = true)
    public Page<RoomResponse> getAdminRooms(AdminRoomListQuery query, AuthenticatedUser currentUser) {
        validateAdminRole(currentUser, "Bạn không có quyền quản lý phòng.");

        int page = query.page() == null ? 0 : query.page();
        int size = query.size() == null ? 10 : query.size();
        String sort = normalizeText(query.sort());
        String sortField = sort == null ? "name" : sort;
        String sortDir = normalizeText(query.sortDir());

        if (page < 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_PAGINATION", "page phải lớn hơn hoặc bằng 0.", "page");
        }

        if (size <= 0 || size > 50) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_PAGINATION", "size phải nằm trong khoảng 1-50.", "size");
        }

        if (!ALLOWED_SORT_FIELDS.contains(sortField)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_SORT", "Trường sort không hợp lệ.", "sort");
        }

        Sort.Direction direction = "desc".equalsIgnoreCase(sortDir) ? Sort.Direction.DESC : Sort.Direction.ASC;
        Pageable pageable = PageRequest.of(page, size, Sort.by(direction, sortField));

        String status = normalizeStatusOrNull(query.status());
        Integer minCapacity = query.minCapacity();
        if (minCapacity != null && minCapacity <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "minCapacity phải lớn hơn 0.", "minCapacity");
        }

        String keyword = normalizeText(query.keyword());
        String keywordPattern = keyword == null ? null : "%" + keyword.toLowerCase(Locale.ROOT) + "%";

        return roomRepository.searchAdminRooms(
                        keywordPattern,
                        query.roomTypeId(),
                        status,
                        minCapacity,
                        pageable
                )
                .map(RoomResponse::from);
    }

    @Transactional
    public RoomResponse createRoom(AdminRoomUpsertRequest request, AuthenticatedUser currentUser) {
        validateAdminRole(currentUser, "Bạn không có quyền quản lý phòng.");

        String code = requiredText(request == null ? null : request.code(), "code", "Mã phòng là bắt buộc.");
        if (roomRepository.existsByCodeIgnoreCase(code)) {
            throw new ApiException(HttpStatus.CONFLICT, "ROOM_CODE_ALREADY_EXISTS", "Mã phòng đã tồn tại.", "code");
        }

        Room room = new Room();
        applyUpsertFields(room, request, false);
        room.setCode(code);

        return RoomResponse.from(roomRepository.save(room));
    }

    @Transactional
    public RoomResponse updateRoom(Long roomId, AdminRoomUpsertRequest request, AuthenticatedUser currentUser) {
        validateAdminRole(currentUser, "Bạn không có quyền quản lý phòng.");

        Room room = requireRoom(roomId);
        String code = requiredText(request == null ? null : request.code(), "code", "Mã phòng là bắt buộc.");

        if (roomRepository.existsByCodeIgnoreCaseAndIdNot(code, room.getId())) {
            throw new ApiException(HttpStatus.CONFLICT, "ROOM_CODE_ALREADY_EXISTS", "Mã phòng đã tồn tại.", "code");
        }

        applyUpsertFields(room, request, true);
        room.setCode(code);

        return RoomResponse.from(roomRepository.save(room));
    }

    @Transactional
    public RoomResponse updateRoomStatus(Long roomId, AdminRoomStatusUpdateRequest request, AuthenticatedUser currentUser) {
        validateAdminRole(currentUser, "Bạn không có quyền quản lý phòng.");

        Room room = requireRoom(roomId);
        String status = normalizeRequiredStatus(request == null ? null : request.status(), "status");

        room.setStatus(status);

        return RoomResponse.from(roomRepository.save(room));
    }

    @Transactional(readOnly = true)
    public java.util.List<RoomScheduleItemResponse> getAdminRoomSchedule(
            Long roomId,
            OffsetDateTime from,
            OffsetDateTime to,
            AuthenticatedUser currentUser
    ) {
        validateAdminRole(currentUser, "Bạn không có quyền quản lý phòng.");
        requireRoom(roomId);
        validateTimeRange(from, to);

        return bookingRepository.findRoomScheduleForAdmin(roomId, from, to).stream()
                .map(RoomScheduleItemResponse::from)
                .toList();
    }

    private void applyUpsertFields(Room room, AdminRoomUpsertRequest request, boolean isUpdate) {
        if (request == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Dữ liệu không hợp lệ.");
        }

        String name = requiredText(request.name(), "name", "Tên phòng là bắt buộc.");
        Integer capacity = request.capacity();
        if (capacity == null || capacity <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Sức chứa phòng phải lớn hơn 0.", "capacity");
        }

        Long roomTypeId = request.roomTypeId();
        if (roomTypeId == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "roomTypeId là bắt buộc.", "roomTypeId");
        }

        RoomType roomType = roomTypeRepository.findById(roomTypeId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.BAD_REQUEST,
                        "VALIDATION_ERROR",
                        "Loại phòng không tồn tại.",
                        "roomTypeId"
                ));

        String status = normalizeRequiredStatus(request.status(), "status");

        room.setName(name);
        room.setLocation(normalizeText(request.location()));
        room.setBuilding(normalizeText(request.building()));
        room.setFloor(normalizeText(request.floor()));
        room.setRoomType(roomType);
        room.setCapacity(capacity);
        room.setAreaSquareMeters(request.areaSquareMeters());
        room.setEquipment(normalizeText(request.equipment()));
        room.setStatus(status);
        room.setDescription(normalizeText(request.description()));

        if (!isUpdate && room.getCode() == null) {
            String createCode = requiredText(request.code(), "code", "Mã phòng là bắt buộc.");
            room.setCode(createCode);
        }
    }

    private Room requireRoom(Long roomId) {
        return roomRepository.findById(roomId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "NOT_FOUND",
                        "Không tìm thấy phòng."
                ));
    }

    private void validateTimeRange(OffsetDateTime from, OffsetDateTime to) {
        if (from == null || to == null) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "VALIDATION_ERROR",
                    "from và to là bắt buộc.",
                    "from/to"
            );
        }

        if (!from.isBefore(to)) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "INVALID_TIME_RANGE",
                    "from phải nhỏ hơn to.",
                    "from/to"
            );
        }
    }

    private String requiredText(String value, String field, String message) {
        String normalized = normalizeText(value);
        if (normalized == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", message, field);
        }
        return normalized;
    }

    private String normalizeStatusOrNull(String status) {
        String normalized = normalizeText(status);
        if (normalized == null) {
            return null;
        }

        String upper = normalized.toUpperCase(Locale.ROOT);
        if (!ALLOWED_ROOM_STATUSES.contains(upper)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Trạng thái phòng không hợp lệ.", "status");
        }
        return upper;
    }

    private String normalizeRequiredStatus(String status, String field) {
        String normalized = normalizeStatusOrNull(status);
        if (normalized == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Trạng thái phòng là bắt buộc.", field);
        }
        return normalized;
    }

    private String normalizeText(String value) {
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
