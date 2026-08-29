package app.repository;

import app.entity.Booking;
import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    interface AdminUserBookingStatsProjection {
        Long getUserId();

        Long getTotalBookingCount();

        Long getPendingBookingCount();

        Long getApprovedBookingCount();

        Long getRecentBookingCount();

        OffsetDateTime getLatestBookingAt();
    }

    Optional<Booking> findByBookingCode(String bookingCode);

    Optional<Booking> findTopByBookingCodeStartingWithOrderByBookingCodeDesc(String bookingCodePrefix);

    List<Booking> findByRequesterIdOrderByCreatedAtDesc(Long requesterId);

    List<Booking> findByRoomIdAndStatus(Long roomId, String status);

  long countByStatus(String status);

    long countByStatusAndStartTimeGreaterThanEqualAndStartTimeLessThan(
            String status,
            OffsetDateTime startTime,
            OffsetDateTime endTime
    );

    @Query("""
        select b
        from Booking b
        join fetch b.requester
        join fetch b.room r
        join fetch r.roomType
        where b.status = :status
        order by b.createdAt desc
        """)
    List<Booking> findAllByStatusOrderByCreatedAtDescWithRequesterAndRoom(@Param("status") String status);

    @Query("""
        select b
        from Booking b
        join fetch b.requester
        join fetch b.room r
        join fetch r.roomType
        where b.startTime >= :startTime
          and b.startTime < :endTime
        order by b.startTime asc, b.createdAt asc
        """)
    List<Booking> findAllByStartTimeGreaterThanEqualAndStartTimeLessThanWithRequesterAndRoom(
            @Param("startTime") OffsetDateTime startTime,
            @Param("endTime") OffsetDateTime endTime
    );

    @Query("""
        select b
        from Booking b
        join fetch b.requester
        join fetch b.room r
        join fetch r.roomType
        where b.id = :id
        """)
    Optional<Booking> findByIdWithRequesterAndRoom(@Param("id") Long id);

    @Query("""
        select b
        from Booking b
        join fetch b.requester
        join fetch b.room r
        join fetch r.roomType
        where b.room.id = :roomId
          and b.status = 'APPROVED'
          and b.startTime < :endTime
          and b.endTime > :startTime
        order by b.startTime asc
        """)
    List<Booking> findApprovedConflictsByRoomIdAndRange(
            @Param("roomId") Long roomId,
            @Param("startTime") OffsetDateTime startTime,
            @Param("endTime") OffsetDateTime endTime
    );

    long countByRequesterIdAndStatusInAndStartTimeGreaterThanEqualAndStartTimeLessThan(
            Long requesterId,
            Collection<String> statuses,
            OffsetDateTime startTime,
            OffsetDateTime endTime
    );

    @Query("""
        select b
        from Booking b
        join fetch b.requester
        where b.room.id = :roomId
          and b.status = 'APPROVED'
          and b.startTime < :to
          and b.endTime > :from
        order by b.startTime asc
        """)
    List<Booking> findApprovedRoomSchedule(
            @Param("roomId") Long roomId,
            @Param("from") OffsetDateTime from,
            @Param("to") OffsetDateTime to
    );

        @Query("""
      select b
      from Booking b
      join fetch b.requester
      where b.room.id = :roomId
        and b.startTime < :to
        and b.endTime > :from
      order by b.startTime asc
      """)
        List<Booking> findRoomScheduleForAdmin(
          @Param("roomId") Long roomId,
          @Param("from") OffsetDateTime from,
          @Param("to") OffsetDateTime to
        );

    @Query("""
      select distinct b
      from Booking b
      join fetch b.requester requester
      join fetch b.room room
      left join fetch b.decidedBy decidedBy
      order by b.createdAt desc
      """)
    List<Booking> findAdminBookingHistory();

    @Query("""
      select distinct b
      from Booking b
      join fetch b.requester requester
      join fetch b.room room
      left join fetch b.decidedBy decidedBy
      where requester.id = :requesterId
      order by b.createdAt desc
      """)
    List<Booking> findAdminBookingHistoryByRequesterId(@Param("requesterId") Long requesterId);

    @Query("""
      select b.requester.id as userId,
             count(b.id) as totalBookingCount,
             count(case when b.status = 'PENDING' then 1 end) as pendingBookingCount,
             count(case when b.status = 'APPROVED' then 1 end) as approvedBookingCount,
             count(case when b.createdAt >= :recentFrom then 1 end) as recentBookingCount,
             max(b.startTime) as latestBookingAt
      from Booking b
      where b.requester.id in :requesterIds
      group by b.requester.id
      """)
    List<AdminUserBookingStatsProjection> findAdminUserBookingStats(
            @Param("requesterIds") Collection<Long> requesterIds,
            @Param("recentFrom") OffsetDateTime recentFrom
    );
}
