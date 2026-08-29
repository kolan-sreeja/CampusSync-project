package app.service;

import app.dto.RoomListItemResponse;
import app.exception.ApiException;
import app.repository.RoomRepository;
import java.time.OffsetDateTime;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RoomSearchService {

    private final RoomRepository roomRepository;

    public RoomSearchService(RoomRepository roomRepository) {
        this.roomRepository = roomRepository;
    }

    @Transactional(readOnly = true)
    public Page<RoomListItemResponse> searchRooms(
            OffsetDateTime start,
            OffsetDateTime end,
            Integer capacity,
            Long roomTypeId,
            String status,
            String keyword,
            Integer page,
            Integer size,
            String sort,
            String sortDir,
            String currentUserRole
    ) {
        // validate datetime pairing
        if ((start == null) ^ (end == null)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_DATETIME_RANGE", "startTime and endTime must be provided together.", "startTime/endTime");
        }

        // pagination validation
        int pg = page == null ? 0 : page;
        int sz = size == null ? 10 : size;
        if (sz > 50) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_PAGINATION", "size must be <= 50", "size");
        }

        // sort validation: only name, capacity, createdAt
        String sortProp = (sort == null || sort.isBlank()) ? "name" : sort;
        if (!("name".equals(sortProp) || "capacity".equals(sortProp) || "createdAt".equals(sortProp))) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_SORT", "unsupported sort field", "sort");
        }

        boolean asc = !"desc".equalsIgnoreCase(sortDir);
        // build pageable with sort
        Sort.Direction dir = asc ? Sort.Direction.ASC : Sort.Direction.DESC;
        String sortPropCol = sortProp.equals("createdAt") ? "createdAt" : sortProp;
        Pageable pageable = PageRequest.of(pg, sz, Sort.by(dir, sortPropCol));

        boolean isAdmin = "ADMIN".equalsIgnoreCase(currentUserRole);

        return roomRepository.searchRooms(start, end, capacity, roomTypeId, status, keyword, pageable, isAdmin);
    }

}
