package app.dto;

import app.entity.Booking;
import app.entity.BookingStatusHistory;
import java.time.OffsetDateTime;
import java.util.List;

public record BookingDetailResponse(
        Long id,
        String bookingCode,
        String title,
        String purpose,
        String bookingFor,
        String groupName,
        Integer attendeeCount,
        String status,
        OffsetDateTime startTime,
        OffsetDateTime endTime,
        BookingDetailRoomResponse room,
        String rejectionReason,
        List<BookingHistoryItemResponse> history
) {

    public static BookingDetailResponse from(Booking booking, List<BookingStatusHistory> histories) {
        return new BookingDetailResponse(
                booking.getId(),
                booking.getBookingCode(),
                booking.getTitle(),
                booking.getPurpose(),
                booking.getBookingFor(),
                booking.getGroupName(),
                booking.getAttendeeCount(),
                booking.getStatus(),
                booking.getStartTime(),
                booking.getEndTime(),
                BookingDetailRoomResponse.from(booking.getRoom()),
                booking.getRejectionReason(),
                histories.stream()
                        .map(BookingHistoryItemResponse::from)
                        .toList()
        );
    }
}