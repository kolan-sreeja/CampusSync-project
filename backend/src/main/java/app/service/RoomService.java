package app.service;

import app.dto.RoomScheduleItemResponse;
import app.dto.RoomResponse;
import app.dto.RoomTypeResponse;
import app.entity.Room;
import app.exception.ApiException;
import app.repository.BookingRepository;
import app.repository.RoomRepository;
import app.repository.RoomTypeRepository;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RoomService {

    private final RoomRepository roomRepository;
    private final RoomTypeRepository roomTypeRepository;
    private final BookingRepository bookingRepository;

    public RoomService(
            RoomRepository roomRepository,
            RoomTypeRepository roomTypeRepository,
            BookingRepository bookingRepository
    ) {
        this.roomRepository = roomRepository;
        this.roomTypeRepository = roomTypeRepository;
        this.bookingRepository = bookingRepository;
    }

    @Transactional(readOnly = true)
    public List<RoomTypeResponse> getRoomTypes() {
        return roomTypeRepository.findAllByOrderByNameAsc().stream()
                .map(RoomTypeResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public RoomResponse getRoomDetail(Long id) {
        return roomRepository.findById(id)
                .map(RoomResponse::from)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "NOT_FOUND",
                        "Không tìm thấy phòng."
                ));
    }

    @Transactional(readOnly = true)
    public List<RoomScheduleItemResponse> getRoomSchedule(Long roomId, OffsetDateTime from, OffsetDateTime to) {
        Room room = roomRepository.findById(roomId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "NOT_FOUND",
                        "Không tìm thấy phòng."
                ));

        validateTimeRange(from, to);

        return bookingRepository.findApprovedRoomSchedule(room.getId(), from, to).stream()
                .map(RoomScheduleItemResponse::from)
                .toList();
    }

    private void validateTimeRange(OffsetDateTime from, OffsetDateTime to) {
        if (from == null || to == null) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "VALIDATION_ERROR",
                    "from và to là bắt buộc.",
                    "from/to"
            );
        }

        if (!from.isBefore(to)) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "INVALID_TIME_RANGE",
                    "from phải nhỏ hơn to.",
                    "from/to"
            );
        }
    }
}