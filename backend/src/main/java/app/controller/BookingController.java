package app.controller;

import app.dto.BookingCreateResponse;
import app.dto.BookingCancelResponse;
import app.dto.BookingDetailResponse;
import app.dto.BookingListItemResponse;
import app.dto.CancelBookingRequest;
import app.dto.CreateBookingRequest;
import app.exception.ApiException;
import app.security.AuthenticatedUser;
import app.service.BookingService;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @PostMapping("/bookings")
    public ResponseEntity<BookingCreateResponse> createBooking(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @RequestBody CreateBookingRequest request
    ) {
        if (currentUser == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Vui lòng đăng nhập.");
        }

        return ResponseEntity.status(HttpStatus.CREATED).body(bookingService.createBooking(request, currentUser));
    }

    @GetMapping("/bookings/my")
    public List<BookingListItemResponse> getMyBookings(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime to,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Boolean upcoming
    ) {
        if (currentUser == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Vui lòng đăng nhập.");
        }

        return bookingService.getMyBookings(currentUser, status, from, to, keyword, upcoming);
    }

    @GetMapping("/bookings/{id}")
    public BookingDetailResponse getMyBookingDetail(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable Long id
    ) {
        if (currentUser == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Vui lòng đăng nhập.");
        }

        return bookingService.getMyBookingDetail(id, currentUser);
    }

    @PostMapping("/bookings/{id}/cancel")
    public ResponseEntity<BookingCancelResponse> cancelBooking(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable Long id,
            @RequestBody CancelBookingRequest request
    ) {
        if (currentUser == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Vui lòng đăng nhập.");
        }

        return ResponseEntity.ok(bookingService.cancelBooking(id, request, currentUser));
    }
}