package app.dto;

public record AdminRoomListQuery(
        String keyword,
        Long roomTypeId,
        String status,
        Integer minCapacity,
        Integer page,
        Integer size,
        String sort,
        String sortDir
) {
}
