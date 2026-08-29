package app.dto;

import app.entity.Room;
import java.time.OffsetDateTime;

public record AdminBookingDashboardMaintenanceRoomResponse(
        Long id,
        String code,
        String name,
        OffsetDateTime expectedAvailableAt
) {

    public static AdminBookingDashboardMaintenanceRoomResponse from(Room room) {
        return new AdminBookingDashboardMaintenanceRoomResponse(
                room.getId(),
                room.getCode(),
                room.getName(),
                null
        );
    }
}