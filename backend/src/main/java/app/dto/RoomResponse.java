package app.dto;

import app.entity.Room;

public record RoomResponse(
        Long id,
        String code,
        String name,
        String location,
        String building,
        String floor,
        RoomTypeResponse roomType,
        Integer capacity,
        Integer areaSquareMeters,
        String equipment,
        String status,
        String description
) {

    public static RoomResponse from(Room room) {
        return new RoomResponse(
                room.getId(),
                room.getCode(),
                room.getName(),
                room.getLocation(),
                room.getBuilding(),
                room.getFloor(),
                RoomTypeResponse.from(room.getRoomType()),
                room.getCapacity(),
                room.getAreaSquareMeters(),
                room.getEquipment(),
                room.getStatus(),
                room.getDescription()
        );
    }
}