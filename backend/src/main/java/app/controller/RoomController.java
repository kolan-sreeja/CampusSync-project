package app.controller;

import app.dto.RoomListItemResponse;
import app.dto.RoomScheduleItemResponse;
import app.dto.RoomResponse;
import app.dto.RoomTypeResponse;
import app.exception.ApiException;
import app.security.AuthenticatedUser;
import app.service.RoomSearchService;
import app.service.RoomService;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class RoomController {

    private final RoomService roomService;
    private final RoomSearchService roomSearchService;

    public RoomController(RoomService roomService, RoomSearchService roomSearchService) {
        this.roomService = roomService;
        this.roomSearchService = roomSearchService;
    }

    @GetMapping("/room-types")
    public List<RoomTypeResponse> getRoomTypes(@AuthenticationPrincipal AuthenticatedUser currentUser) {
        if (currentUser == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Vui lòng đăng nhập.");
        }
        return roomService.getRoomTypes();
    }

    @GetMapping("/rooms/{id}")
    public RoomResponse getRoomDetail(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable Long id
    ) {
        if (currentUser == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Vui lòng đăng nhập.");
        }
        return roomService.getRoomDetail(id);
    }

    @GetMapping("/rooms")
    public org.springframework.data.domain.Page<RoomListItemResponse> searchRooms(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @org.springframework.web.bind.annotation.RequestParam(required = false) java.time.OffsetDateTime startTime,
            @org.springframework.web.bind.annotation.RequestParam(required = false) java.time.OffsetDateTime endTime,
            @org.springframework.web.bind.annotation.RequestParam(required = false) Integer capacity,
            @org.springframework.web.bind.annotation.RequestParam(required = false) Long roomTypeId,
            @org.springframework.web.bind.annotation.RequestParam(required = false) String status,
            @org.springframework.web.bind.annotation.RequestParam(required = false) String keyword,
            @org.springframework.web.bind.annotation.RequestParam(required = false, defaultValue = "0") Integer page,
            @org.springframework.web.bind.annotation.RequestParam(required = false, defaultValue = "10") Integer size,
            @org.springframework.web.bind.annotation.RequestParam(required = false, defaultValue = "name") String sort,
            @org.springframework.web.bind.annotation.RequestParam(required = false, defaultValue = "asc") String sortDir
    ) {
        if (currentUser == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Vui lòng đăng nhập.");
        }

        return roomSearchService.searchRooms(startTime, endTime, capacity, roomTypeId, status, keyword, page, size, sort, sortDir, currentUser.role());
    }

    @GetMapping("/rooms/{id}/schedule")
    public List<RoomScheduleItemResponse> getRoomSchedule(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable Long id,
            @RequestParam OffsetDateTime from,
            @RequestParam OffsetDateTime to
    ) {
        if (currentUser == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Vui lòng đăng nhập.");
        }

        return roomService.getRoomSchedule(id, from, to);
    }
}