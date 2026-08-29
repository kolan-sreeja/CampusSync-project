# Backend AGENTS.md

Quy ước này áp dụng khi làm việc trong `backend/`.

## Tài liệu phải đọc

1. `../AGENTS.md`
2. `../.agent/campus-booking-skill.md`
3. `../PROJECT_PROGRESS.md`
4. Business rule liên quan trong `../../BD`
5. API contract liên quan trong `../../tai-lieu-api`
6. Database doc/schema trong `../../tai-lieu-database`
7. Migration hiện có trong `src/main/resources/db/migration`

Nếu thiếu BD/API/database doc cần thiết, dừng lại và yêu cầu sync tài liệu private.

## Cấu trúc package

```text
src/main/java/app/
  config/
  controller/
  dto/
  entity/
  exception/
  repository/
  security/
  service/
```

## Quy ước implement API

- Endpoint đặt dưới `/api`.
- Controller mỏng, không nhồi business rule.
- Service xử lý nghiệp vụ, rule, transaction và gọi repository.
- Repository chỉ truy cập dữ liệu.
- DTO kiểm soát request/response, không trả entity khi response cần ẩn field.
- JSON dùng `camelCase`.
- Không trả `passwordHash`.
- Lỗi API theo format hiện có: `{ "error": { "code", "message", "field" } }`.

## Entity/OOP

- Entity map schema hiện có, không tự ý đổi tên bảng/cột.
- Field private, truy cập qua getter/setter hoặc constructor rõ ràng.
- Tên class PascalCase, tên method/field camelCase.
- Business behavior thuộc service/domain phù hợp, không để controller xử lý rule.
- Giữ code đơn giản, đúng đồ án OOP, không over-engineer.

## Database/Flyway

- Schema quản lý bằng Flyway migration.
- Không sửa migration đã share hoặc đã chạy trên máy người khác.
- Khi đổi schema, tạo migration mới rồi cập nhật entity tương ứng.
- Table/column dùng `snake_case`.
- Sau khi sửa entity/schema, chạy backend để Hibernate `validate`.

## Security/auth

- Public endpoint phải khai báo rõ trong `SecurityConfig`.
- Endpoint cần quyền phải dựa vào backend security, không tin frontend.
- Access token dùng `Authorization: Bearer <token>`.
- Refresh token dùng HttpOnly cookie `refresh_token`.
- Không log token/password.

## Env

- Backend local chỉ đọc `backend/.env`.
- Root `.env` chỉ dành cho Docker Compose, không dùng làm env local cho Spring Boot.
- Khi thêm biến backend mới, cập nhật `backend/.env.example` và `backend/README.md`.

## Lệnh kiểm tra

PowerShell:

```powershell
.\mvnw.cmd -q -DskipTests package
```

Nếu task chạm API auth hoặc business rule, smoke test endpoint tương ứng bằng browser/devtool/curl/Postman và ghi lại trong PR.

## Không làm

- Không hardcode dữ liệu demo trong service/controller.
- Không dùng migration để xóa dữ liệu thật nếu không có yêu cầu rõ.
- Không bỏ qua lỗi validate bằng cách đổi `ddl-auto`.
- Không thêm dependency lớn khi chưa thật cần.
