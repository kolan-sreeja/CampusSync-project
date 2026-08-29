package app.repository;

import app.entity.User;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmailIgnoreCaseAndActiveTrue(String email);

    Optional<User> findByIdAndActiveTrue(Long id);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByStudentCodeIgnoreCase(String studentCode);

    @Query(
        value = """
        select u
        from User u
        join fetch u.role
        where (:keyword is null
            or lower(u.fullName) like :keyword
            or lower(u.studentCode) like :keyword
            or lower(u.email) like :keyword)
          and (:active is null or u.active = :active)
          and (:className is null or lower(u.className) = :className)
        """,
        countQuery = """
        select count(u)
        from User u
        where (:keyword is null
            or lower(u.fullName) like :keyword
            or lower(u.studentCode) like :keyword
            or lower(u.email) like :keyword)
          and (:active is null or u.active = :active)
          and (:className is null or lower(u.className) = :className)
        """
    )
    Page<User> searchAdminUsers(
            @Param("keyword") String keyword,
            @Param("active") Boolean active,
            @Param("className") String className,
            Pageable pageable
    );
}
