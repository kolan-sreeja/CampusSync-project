package app.repository;

import app.entity.Room;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RoomRepository extends JpaRepository<Room, Long>, RoomRepositoryCustom {

    boolean existsByCodeIgnoreCase(String code);

    boolean existsByCodeIgnoreCaseAndIdNot(String code, Long id);

    long countByStatus(String status);

    List<Room> findByStatusOrderByCodeAsc(String status);

    @EntityGraph(attributePaths = {"roomType"})
    @Query("""
        select r
        from Room r
                where (:keywordPattern is null
                        or lower(r.code) like :keywordPattern
                        or lower(r.name) like :keywordPattern)
          and (:roomTypeId is null or r.roomType.id = :roomTypeId)
                    and (:status is null or r.status = :status)
          and (:minCapacity is null or r.capacity >= :minCapacity)
        """)
    Page<Room> searchAdminRooms(
                        @Param("keywordPattern") String keywordPattern,
            @Param("roomTypeId") Long roomTypeId,
            @Param("status") String status,
            @Param("minCapacity") Integer minCapacity,
            Pageable pageable
    );

}
