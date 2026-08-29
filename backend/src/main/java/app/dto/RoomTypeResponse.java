package app.dto;

import app.entity.RoomType;

public record RoomTypeResponse(
        Long id,
        String code,
        String name
) {

    public static RoomTypeResponse from(RoomType roomType) {
        return new RoomTypeResponse(
                roomType.getId(),
                roomType.getCode(),
                roomType.getName()
        );
    }
}