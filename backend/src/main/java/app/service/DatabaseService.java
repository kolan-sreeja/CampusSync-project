package app.service;

import app.dto.HealthResponse;
import app.repository.RoomRepository;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public class DatabaseService {

    private final JdbcTemplate jdbcTemplate;
    private final RoomRepository roomRepository;

    public DatabaseService(JdbcTemplate jdbcTemplate, RoomRepository roomRepository) {
        this.jdbcTemplate = jdbcTemplate;
        this.roomRepository = roomRepository;
    }

    public HealthResponse checkConnection() {
        return jdbcTemplate.queryForObject(
                "select current_database() as database_name, current_user as current_user, now() as server_time",
                (resultSet, rowNum) -> new HealthResponse(
                        "ok",
                        "Backend đang chạy và kết nối được PostgreSQL",
                        resultSet.getString("database_name"),
                        resultSet.getString("current_user"),
                        resultSet.getTimestamp("server_time").toInstant(),
                        roomRepository.count()
                )
        );
    }
}
