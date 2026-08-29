package app.dto;

import java.time.OffsetDateTime;

public record RoomListItemResponse(
        Long id,
        String code,
        String name,
        String location,
        String building,
        String floor,
        Long roomTypeId,
        String roomTypeCode,
        String roomTypeName,
        Integer capacity,
        Integer areaSquareMeters,
        String equipment,
        String status,
        Boolean bookable,
        String availabilityCode,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {
}
