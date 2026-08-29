# Backend

Backend là REST API cho UniBooking, viết bằng Java Spring Boot. Mục tiêu của code backend là rõ nghiệp vụ, dễ demo OOP và dễ mở rộng theo từng màn trong BD.

## Công nghệ

- Java 21
- Spring Boot 4
- Spring Web
- Spring Security
- Spring Data JPA
- Flyway
- PostgreSQL

## Cấu trúc

```text
backend/
  src/main/java/app/
    BackendApplication.java
    config/        # Cấu hình JSON, bean dùng chung
    controller/    # REST controller, chỉ nhận request và trả response
    dto/           # Request/response DTO
    entity/        # JPA entity map với database
    exception/     # API exception và handler
    repository/    # Spring Data repository
    security/      # Security config, JWT filter, authenticated principal
    service/       # Business logic
  src/main/resources/
    application.properties
    db/migration/  # Flyway SQL migration
```

## Chuẩn bị env

Backend local dùng env riêng trong thư mục `backend/`. Không đọc root `.env`; root `.env` chỉ dành cho Docker Compose.

Tạo file env local từ file mẫu khi đang đứng trong `backend/`:

```powershell
Copy-Item .env.example .env
```

Bash:

```bash
cp .env.example .env
```

Spring Boot import `backend/.env` thông qua `spring.config.import=optional:file:.env[.properties]`, vì vậy hãy chạy lệnh Maven từ thư mục `backend`.

Các biến thường dùng:

| Biến | Ý nghĩa |
| --- | --- |
| `SERVER_PORT` | Port backend |
| `SPRING_DATASOURCE_URL` | JDBC URL PostgreSQL |
| `SPRING_DATASOURCE_USERNAME` | User database |
| `SPRING_DATASOURCE_PASSWORD` | Password database |
| `APP_JWT_SECRET` | Secret ký JWT, nên set riêng ngoài local demo |
| `APP_CORS_ALLOWED_ORIGINS` | Danh sách origin frontend được phép gọi API, phân tách bằng dấu phẩy |

## Chạy local

Chạy database trước từ repo root:

```bash
docker compose up -d db
```

Chạy backend:

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

Build kiểm tra:

```powershell
.\mvnw.cmd -q -DskipTests package
```

## Chạy bằng Docker

Từ repo root:

```bash
docker compose up -d --build backend
```

Backend Docker dùng database service `db` trong Docker network.

## API hiện có

| Method | Path | Auth | Mục đích |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Health check |
| `POST` | `/api/auth/register` | Public | Đăng ký sinh viên |
| `POST` | `/api/auth/login` | Public | Đăng nhập |
| `POST` | `/api/auth/refresh` | Refresh cookie | Cấp access token mới |
| `POST` | `/api/auth/logout` | Public/refresh cookie | Clear refresh cookie |
| `GET` | `/api/users/me` | Bearer token | Lấy user hiện tại |

## Auth convention

- Login/refresh trả `accessToken`, `tokenType`, `expiresIn`, `user`.
- Access token hết hạn sau 15 phút.
- Refresh token hết hạn sau 7 ngày.
- Refresh token nằm trong HttpOnly cookie `refresh_token`.
- Cookie local dev: `Path=/api/auth`, `SameSite=Lax`, `Secure=false`.
- Không trả `passwordHash` ra DTO.
- JSON dùng `camelCase`.

## Package convention

- `controller`: không chứa business rule, chỉ validate luồng HTTP cơ bản và gọi service.
- `service`: nơi xử lý nghiệp vụ, rule, auth/session và transaction.
- `repository`: chỉ truy cập dữ liệu, không chứa rule trình diễn.
- `entity`: map schema, field private, truy cập qua getter/setter hoặc constructor rõ ràng.
- `dto`: request/response cho API, tránh trả entity trực tiếp khi response cần kiểm soát field.
- `exception`: chuẩn hóa lỗi API theo format `{ "error": { "code", "message", "field" } }`.

## Migration

Flyway là nguồn sự thật cho schema. Không sửa migration đã được chia sẻ; nếu cần thay đổi, tạo migration mới.

Migration hiện có:

- `V20260406_001__create_rooms_table.sql`
- `V20260512_001__expand_booking_schema.sql`
- `V20260512_002__insert_required_reference_data.sql`
- `V20260512_003__add_user_class_name.sql`

Khi backend khởi động, Flyway tự áp dụng migration chưa chạy. Hibernate dùng:

```properties
spring.jpa.hibernate.ddl-auto=validate
```

Nếu entity lệch schema, app sẽ fail lúc start để phát hiện sớm.

## Tài khoản bàn giao

Tài khoản bàn giao nằm trong database backup ở `../ban-giao-noi-bo/backup-database`, không nằm trong Flyway migration và không ghi trực tiếp trong repo. Xem thông tin đăng nhập trong tài liệu bàn giao nội bộ.

## Quy trình thêm API mới

1. Đọc BD/API/database doc liên quan.
2. Nếu cần schema mới, tạo Flyway migration trước.
3. Tạo/cập nhật entity và repository.
4. Tạo DTO request/response.
5. Implement service chứa business rule.
6. Tạo controller mỏng gọi service.
7. Bổ sung security rule nếu endpoint cần role.
8. Chạy build và smoke test API.

## Không làm

- Không hardcode dữ liệu demo trong service/controller.
- Không kiểm tra quyền chỉ ở frontend.
- Không trả entity chứa field nhạy cảm.
- Không sửa migration cũ để “cho nhanh”.
