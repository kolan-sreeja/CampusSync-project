package app.dto;

public record AdminRoomUpsertRequest(
        String code,
        String name,
        String location,
        String building,
        String floor,
        Long roomTypeId,
        Integer capacity,
        Integer areaSquareMeters,
        String equipment,
        String status,
        String description
) {
}
