package app.dto;

import app.entity.Room;

public record AdminBookingDetailRoomResponse(
        Long id,
        String code,
        String name,
        Integer capacity,
        String status
) {

    public static AdminBookingDetailRoomResponse from(Room room) {
        if (room == null) {
            return null;
        }

        return new AdminBookingDetailRoomResponse(
                room.getId(),
                room.getCode(),
                room.getName(),
                room.getCapacity(),
                room.getStatus()
        );
    }
}