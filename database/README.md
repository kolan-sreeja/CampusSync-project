# Database

## Hệ quản trị

PostgreSQL

## Migration

Schema được quản lý bằng Flyway.

Thư mục migration:

```text
backend/src/main/resources/db/migration
```

Khi backend local hoặc backend Docker khởi động, Flyway sẽ tự chạy các migration chưa áp dụng.

Các migration chính:

- `V20260406_001__create_rooms_table.sql`: tạo bảng phòng ban đầu.
- `V20260512_001__expand_booking_schema.sql`: tạo schema nghiệp vụ booking.
- `V20260512_002__insert_required_reference_data.sql`: tạo dữ liệu danh mục bắt buộc như role và loại phòng.
- `V20260512_003__add_user_class_name.sql`: bổ sung lớp hiển thị cho user.

Tài khoản bàn giao không seed bằng migration, mà nằm trong database backup riêng. File backup restore nằm ở `../ban-giao-noi-bo/backup-database`; thông tin đăng nhập nằm trong tài liệu bàn giao nội bộ, không ghi trực tiếp trong repo.

## Cấu hình local

- Host local: `localhost`
- Port local: đọc từ `DB_PORT` trong `.env`
- Database: đọc từ `POSTGRES_DB`
- User: đọc từ `POSTGRES_USER`
- Password: đọc từ `POSTGRES_PASSWORD`

## Nguyên tắc quản lý schema

- Schema trong nhóm được quản lý bằng migration, không quản lý thủ công trên từng máy.
- Khi thay đổi schema, tạo migration mới thay vì sửa migration đã được chia sẻ.
- Khi backend khởi động thành công, có thể xem như migration cần thiết đã được áp dụng.
