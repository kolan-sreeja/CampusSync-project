package app.repository;

import app.dto.RoomListItemResponse;
import java.time.OffsetDateTime;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface RoomRepositoryCustom {

    Page<RoomListItemResponse> searchRooms(
            OffsetDateTime start,
            OffsetDateTime end,
            Integer capacity,
            Long roomTypeId,
            String status,
            String keyword,
            Pageable pageable,
            boolean isAdmin
    );

}
