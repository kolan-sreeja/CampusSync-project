package app.dto;

import java.time.OffsetDateTime;
import java.util.List;

public record AdminBookingDetailResponse(
        Long id,
        String bookingCode,
        AdminBookingDetailRequesterResponse requester,
        AdminBookingDetailRoomResponse room,
        String bookingFor,
        String groupName,
        Integer attendeeCount,
        String title,
        String purpose,
        OffsetDateTime startTime,
        OffsetDateTime endTime,
        String status,
        List<AdminBookingDetailConflictItemResponse> conflicts
) {
}