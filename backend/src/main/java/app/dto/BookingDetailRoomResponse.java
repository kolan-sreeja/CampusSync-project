package app.dto;

import app.entity.Room;

public record BookingDetailRoomResponse(
        Long id,
        String code,
        String name,
        Integer capacity
) {

    public static BookingDetailRoomResponse from(Room room) {
        return new BookingDetailRoomResponse(
                room.getId(),
                room.getCode(),
                room.getName(),
                room.getCapacity()
        );
    }
}