package app.controller;

import app.dto.HealthResponse;
import app.service.DatabaseService;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class HealthController {

    private final DatabaseService databaseService;

    public HealthController(DatabaseService databaseService) {
        this.databaseService = databaseService;
    }

    @GetMapping("/health")
    public ResponseEntity<?> health() {
        try {
            HealthResponse response = databaseService.checkConnection();
            return ResponseEntity.ok(response);
        } catch (Exception exception) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(
                    Map.of(
                            "status", "error",
                            "message", "Backend đang chạy nhưng không kết nối được PostgreSQL",
                            "error", exception.getMessage()
                    )
            );
        }
    }
}
