package app.repository;

import app.entity.RoomType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RoomTypeRepository extends JpaRepository<RoomType, Long> {

    Optional<RoomType> findByCode(String code);

    List<RoomType> findAllByOrderByNameAsc();
}
