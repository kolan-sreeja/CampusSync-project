package app.controller;

import app.dto.AdminBookingApproveResponse;
import app.dto.AdminBookingDashboardResponse;
import app.dto.AdminBookingDetailResponse;
import app.dto.AdminBookingHistoryItemResponse;
import app.dto.AdminBookingRejectResponse;
import app.dto.AdminPendingBookingItemResponse;
import app.dto.AdminRejectBookingRequest;
import app.exception.ApiException;
import app.security.AuthenticatedUser;
import app.service.AdminBookingService;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
public class AdminBookingController {

    private final AdminBookingService adminBookingService;

    public AdminBookingController(AdminBookingService adminBookingService) {
        this.adminBookingService = adminBookingService;
    }

    @GetMapping("/dashboard")
    public AdminBookingDashboardResponse getDashboard(@AuthenticationPrincipal AuthenticatedUser currentUser) {
        if (currentUser == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Vui lòng đăng nhập.");
        }

        return adminBookingService.getDashboard(currentUser);
    }

    @GetMapping("/bookings/pending")
    public List<AdminPendingBookingItemResponse> getPendingBookings(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) Long roomId,
            @RequestParam(required = false) Long roomTypeId,
            @RequestParam(required = false) String requesterKeyword,
            @RequestParam(required = false) String bookingFor,
            @RequestParam(required = false) Boolean hasConflict
    ) {
        if (currentUser == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Vui lòng đăng nhập.");
        }

        return adminBookingService.getPendingBookings(currentUser, date, roomId, roomTypeId, requesterKeyword, bookingFor, hasConflict);
    }

    @GetMapping("/bookings/{id}")
    public AdminBookingDetailResponse getBookingDetail(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable Long id
    ) {
        if (currentUser == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Vui lòng đăng nhập.");
        }

        return adminBookingService.getBookingDetail(id, currentUser);
    }

    @PostMapping("/bookings/{id}/approve")
    public AdminBookingApproveResponse approveBooking(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable Long id
    ) {
        if (currentUser == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Vui lòng đăng nhập.");
        }

        return adminBookingService.approveBooking(id, currentUser);
    }

    @PostMapping("/bookings/{id}/reject")
    public AdminBookingRejectResponse rejectBooking(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable Long id,
            @RequestBody AdminRejectBookingRequest request
    ) {
        if (currentUser == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Vui lòng đăng nhập.");
        }

        return adminBookingService.rejectBooking(id, request, currentUser);
    }

    @GetMapping("/bookings")
    public List<AdminBookingHistoryItemResponse> getBookingHistory(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) Long roomId,
            @RequestParam(required = false) String requesterKeyword,
            @RequestParam(required = false) String bookingFor
    ) {
        if (currentUser == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Vui lòng đăng nhập.");
        }

        return adminBookingService.getBookingHistory(currentUser, status, from, to, roomId, requesterKeyword, bookingFor);
    }
}