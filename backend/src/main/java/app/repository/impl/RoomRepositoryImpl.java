package app.repository.impl;

import app.dto.RoomListItemResponse;
import app.repository.RoomRepositoryCustom;
import jakarta.persistence.EntityManager;
import jakarta.persistence.Query;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Repository;

@Repository
public class RoomRepositoryImpl implements RoomRepositoryCustom {

    private final EntityManager em;

    public RoomRepositoryImpl(EntityManager em) {
        this.em = em;
    }

    @Override
    public Page<RoomListItemResponse> searchRooms(
            OffsetDateTime start,
            OffsetDateTime end,
            Integer capacity,
            Long roomTypeId,
            String status,
            String keyword,
            Pageable pageable,
            boolean isAdmin
    ) {

        StringBuilder where = new StringBuilder(" WHERE 1=1 ");

        if (capacity != null) {
            where.append(" AND r.capacity >= :capacity ");
        }

        if (roomTypeId != null) {
            where.append(" AND r.room_type_id = :roomTypeId ");
        }

        if (status != null && !status.isBlank()) {
            where.append(" AND r.status = :status ");
        }

        if (keyword != null && !keyword.isBlank()) {
            where.append(" AND (r.code ILIKE :kw OR r.name ILIKE :kw) ");
        }

        // student không thấy inactive
        if (!isAdmin) {
            where.append(" AND r.status <> 'INACTIVE' ");
        }

        boolean hasTime = start != null && end != null;

        String overlapExists =
                """
                EXISTS (
                    SELECT 1
                    FROM bookings b
                    WHERE b.room_id = r.id
                      AND b.status = 'APPROVED'
                      AND b.start_time < :end
                      AND b.end_time > :start
                )
                """;

        String availabilityCase =
                """
                CASE
                    WHEN r.status = 'INACTIVE' THEN 'INACTIVE'
                    WHEN r.status = 'MAINTENANCE' THEN 'MAINTENANCE'
                """;

        if (hasTime) {
            availabilityCase += " WHEN " + overlapExists + " THEN 'BOOKED' ";
        }

        availabilityCase += " ELSE 'AVAILABLE' END AS availability_code ";

        String bookableExpr;

        if (hasTime) {
            bookableExpr =
                    """
                    CASE
                        WHEN r.status = 'AVAILABLE'
                         AND NOT (
                    """
                            + overlapExists
                            + """
                    )
                        THEN true
                        ELSE false
                    END AS bookable
                    """;
        } else {
            bookableExpr =
                    """
                    CASE
                        WHEN r.status = 'AVAILABLE'
                        THEN true
                        ELSE false
                    END AS bookable
                    """;
        }

        String orderBy = " ORDER BY r.name ASC ";

        if (pageable.getSort().isSorted()) {

            var sort = pageable.getSort().iterator().next();

            String prop = sort.getProperty();
            String dir = sort.isAscending() ? "ASC" : "DESC";

            if (prop.equals("name")) {
                orderBy = " ORDER BY r.name " + dir;
            } else if (prop.equals("capacity")) {
                orderBy = " ORDER BY r.capacity " + dir + ", r.name ASC ";
            } else if (prop.equals("createdAt")) {
                orderBy = " ORDER BY r.created_at " + dir + ", r.name ASC ";
            }
        }

        String sql =
                """
                SELECT
                    r.id,
                    r.code,
                    r.name,
                    r.location,
                    r.building,
                    r.floor,
                    r.room_type_id,
                    rt.code,
                    rt.name,
                    r.capacity,
                    r.area_square_meters,
                    r.equipment,
                    r.status,
                """
                + availabilityCase
                + """
                    ,
                """
                + bookableExpr
                + """
                    ,
                    r.created_at,
                    r.updated_at
                FROM rooms r
                JOIN room_types rt
                    ON rt.id = r.room_type_id
                """
                + where
                + orderBy
                + """
                
                LIMIT :limit
                OFFSET :offset
                """;

        Query q = em.createNativeQuery(sql);

        if (capacity != null) {
            q.setParameter("capacity", capacity);
        }

        if (roomTypeId != null) {
            q.setParameter("roomTypeId", roomTypeId);
        }

        if (status != null && !status.isBlank()) {
            q.setParameter("status", status);
        }

        if (keyword != null && !keyword.isBlank()) {
            q.setParameter("kw", "%" + keyword + "%");
        }

        if (hasTime) {
            q.setParameter("start", start);
            q.setParameter("end", end);
        }

        q.setParameter("limit", pageable.getPageSize());
        q.setParameter("offset", pageable.getOffset());

        @SuppressWarnings("unchecked")
        List<Object[]> rows = q.getResultList();

        List<RoomListItemResponse> items = new ArrayList<>();

        for (Object[] r : rows) {

            Instant createdInstant = (Instant) r[15];
            Instant updatedInstant = (Instant) r[16];

            RoomListItemResponse dto = new RoomListItemResponse(
                    ((Number) r[0]).longValue(),
                    (String) r[1],
                    (String) r[2],
                    (String) r[3],
                    (String) r[4],
                    (String) r[5],
                    r[6] != null ? ((Number) r[6]).longValue() : null,
                    (String) r[7],
                    (String) r[8],
                    r[9] != null ? ((Number) r[9]).intValue() : null,
                    r[10] != null ? ((Number) r[10]).intValue() : null,
                    (String) r[11],
                    (String) r[12],
                    r[14] != null && (Boolean) r[14],
                    (String) r[13],
                    createdInstant != null
                            ? createdInstant.atOffset(ZoneOffset.UTC)
                            : null,
                    updatedInstant != null
                            ? updatedInstant.atOffset(ZoneOffset.UTC)
                            : null
            );

            items.add(dto);
        }

        String countSql =
                """
                SELECT COUNT(1)
                FROM rooms r
                JOIN room_types rt
                    ON rt.id = r.room_type_id
                """
                        + where;

        Query cq = em.createNativeQuery(countSql);

        if (capacity != null) {
            cq.setParameter("capacity", capacity);
        }

        if (roomTypeId != null) {
            cq.setParameter("roomTypeId", roomTypeId);
        }

        if (status != null && !status.isBlank()) {
            cq.setParameter("status", status);
        }

        if (keyword != null && !keyword.isBlank()) {
            cq.setParameter("kw", "%" + keyword + "%");
        }

        Number total = (Number) cq.getSingleResult();

        return new PageImpl<>(items, pageable, total.longValue());
    }
}