package app.controller;

import app.dto.AdminRoomListQuery;
import app.dto.AdminRoomStatusUpdateRequest;
import app.dto.AdminRoomUpsertRequest;
import app.dto.RoomResponse;
import app.dto.RoomScheduleItemResponse;
import app.exception.ApiException;
import app.security.AuthenticatedUser;
import app.service.AdminRoomService;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/rooms")
public class AdminRoomController {

    private final AdminRoomService adminRoomService;

    public AdminRoomController(AdminRoomService adminRoomService) {
        this.adminRoomService = adminRoomService;
    }

    @GetMapping
    public Page<RoomResponse> getAdminRooms(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Long roomTypeId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Integer minCapacity,
            @RequestParam(required = false, defaultValue = "0") Integer page,
            @RequestParam(required = false, defaultValue = "10") Integer size,
            @RequestParam(required = false, defaultValue = "name") String sort,
            @RequestParam(required = false, defaultValue = "asc") String sortDir
    ) {
        if (currentUser == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Vui lòng đăng nhập.");
        }

        return adminRoomService.getAdminRooms(
                new AdminRoomListQuery(keyword, roomTypeId, status, minCapacity, page, size, sort, sortDir),
                currentUser
        );
    }

    @PostMapping
    public RoomResponse createRoom(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @RequestBody AdminRoomUpsertRequest request
    ) {
        if (currentUser == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Vui lòng đăng nhập.");
        }

        return adminRoomService.createRoom(request, currentUser);
    }

    @PutMapping("/{id}")
    public RoomResponse updateRoom(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable Long id,
            @RequestBody AdminRoomUpsertRequest request
    ) {
        if (currentUser == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Vui lòng đăng nhập.");
        }

        return adminRoomService.updateRoom(id, request, currentUser);
    }

    @PatchMapping("/{id}/status")
    public RoomResponse updateRoomStatus(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable Long id,
            @RequestBody AdminRoomStatusUpdateRequest request
    ) {
        if (currentUser == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Vui lòng đăng nhập.");
        }

        return adminRoomService.updateRoomStatus(id, request, currentUser);
    }

    @GetMapping("/{id}/schedule")
    public List<RoomScheduleItemResponse> getAdminRoomSchedule(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable Long id,
            @RequestParam OffsetDateTime from,
            @RequestParam OffsetDateTime to
    ) {
        if (currentUser == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Vui lòng đăng nhập.");
        }

        return adminRoomService.getAdminRoomSchedule(id, from, to, currentUser);
    }
}
