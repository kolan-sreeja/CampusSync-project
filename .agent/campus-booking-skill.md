# Campus Booking Agent Skill

Skill này là hướng dẫn bắt buộc cho AI assistant hoặc thành viên dùng AI khi làm việc trong repo `campus-booking-system`.

## 1. Nguồn Tài Liệu

Tài liệu private được đặt ngang cấp với repo code:

```text
project/
  campus-booking-system/
  BD/
  tai-lieu-api/
  tai-lieu-database/
  design/
  develop-guide/
  00-ban-do-tai-lieu.md
```

Khi đang đứng trong repo `campus-booking-system`, đường dẫn tài liệu là:

| Tài liệu | Đường dẫn |
| --- | --- |
| Bản đồ tài liệu | `../00-ban-do-tai-lieu.md` |
| Business Description | `../BD/00-index.md` |
| User BD | `../BD/02-user-site.md` |
| Admin BD | `../BD/03-admin-site.md` |
| Business rules | `../BD/04-business-rules.md` |
| Flow | `../BD/06-business-flow.md` |
| API doc | `../tai-lieu-api/00-index.md` |
| Database doc | `../tai-lieu-database/00-index.md` |
| Design map | `../design/01-screen-map.md` |
| Design corrections | `../design/02-design-corrections.md` |
| Develop guide | `../develop-guide/01-huong-dan-cho-nguoi-moi.md` |
| Project progress | `PROJECT_PROGRESS.md` |

Nếu thiếu các folder tài liệu private, dừng lại và yêu cầu sync tài liệu từ Google Drive trước khi implement nghiệp vụ.

## 2. Quy Trình Chung Trước Khi Code

1. Mở `PROJECT_PROGRESS.md` để xác định task code, scope, branch, status.
2. Đọc BD liên quan trước khi đọc code.
3. Đọc API doc nếu task có request/response.
4. Đọc database doc nếu task có entity, repository, migration hoặc query.
5. Đọc design map và folder design nếu task frontend.
6. Chỉ implement đúng task được giao.
7. Cập nhật `PROJECT_PROGRESS.md` nếu status/progress thay đổi.

## 3. Khi Implement FE Một Màn

Ví dụ task: `U-03`, `A-02`.

Bắt buộc đọc:

1. `PROJECT_PROGRESS.md`
2. `../BD/02-user-site.md` hoặc `../BD/03-admin-site.md`
3. `../BD/04-business-rules.md`
4. `../tai-lieu-api/00-index.md` và file API liên quan
5. `../design/01-screen-map.md`
6. `../design/02-design-corrections.md`
7. Folder design của màn, ví dụ:
   - `../design/student-ui/u-03-tim-phong-trong`
   - `../design/admin-ui/a-02-hang-doi-duyet`

Nguyên tắc:

- `screen.png` là hình tham chiếu chính.
- `code.html` chỉ là tham khảo layout/text, không bắt buộc copy nguyên xi.
- Text UI dùng tiếng Việt có dấu.
- Không tạo landing page.
- Không implement màn khác nếu task không yêu cầu.
- Frontend có thể ẩn nút theo role, nhưng backend vẫn phải kiểm tra quyền.

## 4. Khi Implement BE/API

Bắt buộc đọc:

1. `PROJECT_PROGRESS.md`
2. `../BD/04-business-rules.md`
3. API file liên quan trong `../tai-lieu-api`
4. `../tai-lieu-database/02-schema.dbml`
5. Migration trong `backend/src/main/resources/db/migration`

Nguyên tắc:

- Controller mỏng.
- Business rule nằm ở service.
- Repository chỉ truy cập dữ liệu.
- DTO dùng cho request/response.
- Không trả `passwordHash`.
- Không sửa migration cũ đã share; tạo migration mới.
- Endpoint đặt dưới `/api`.
- JSON response dùng `camelCase`.

## 5. Khi Implement Full Feature

Ví dụ: `U-05 tạo yêu cầu đặt phòng` hoặc `A-03 duyệt booking`.

Bắt buộc đọc:

1. BD màn hình liên quan.
2. `../BD/06-business-flow.md`.
3. API doc liên quan.
4. Database doc liên quan.
5. Folder design của màn.
6. `../design/02-design-corrections.md`.
7. Task trong `PROJECT_PROGRESS.md`.

Quy trình nên đi theo thứ tự:

1. Chốt API request/response.
2. Chốt DB/entity cần dùng.
3. Implement backend service/API.
4. Implement frontend screen.
5. Kết nối FE/BE.
6. Smoke test flow chính.
7. Cập nhật progress.

## 6. Mapping Task Nhanh

| Task | BD | Design | API |
| --- | --- | --- | --- |
| `U-01` | `../BD/02-user-site.md` | `../design/student-ui/u-01-dang-nhap-dang-ky` | `../tai-lieu-api/02-auth-users.md` |
| `U-03` | `../BD/02-user-site.md` | `../design/student-ui/u-03-tim-phong-trong` | `../tai-lieu-api/03-rooms.md` |
| `U-05` | `../BD/02-user-site.md` | `../design/student-ui/u-05-tao-yeu-cau-dat-phong` | `../tai-lieu-api/04-bookings.md` |
| `A-02` | `../BD/03-admin-site.md` | `../design/admin-ui/a-02-hang-doi-duyet` | `../tai-lieu-api/05-admin.md` |
| `A-03` | `../BD/03-admin-site.md` | `../design/admin-ui/a-03-chi-tiet-duyet-yeu-cau` | `../tai-lieu-api/05-admin.md` |
| `A-05` | `../BD/03-admin-site.md` | `../design/admin-ui/a-05-them-sua-phong` | `../tai-lieu-api/05-admin.md` |

## 7. Branch Và Progress

Mỗi task dùng một branch:

```text
<type>/<scope>-<task-code>-<short-name>
```

Ví dụ:

```text
feature/fe-u03-room-search
feature/be-be07-student-bookings
feature/full-u05-create-booking
```

Trước khi code, cập nhật `PROJECT_PROGRESS.md`:

- `Owner`
- `Branch`
- `Status = IN_PROGRESS`

Khi mở PR:

- `Status = REVIEW`
- cập nhật `Actual` nếu cần

Khi merge:

- `Status = DONE`
- `Progress = 100%`

## 8. Điều Tuyệt Đối Tránh

- Không tự thêm chức năng lớn ngoài BD.
- Không đổi database mà thiếu migration.
- Không sửa migration cũ đã chạy trên máy người khác.
- Không hard delete phòng; dùng trạng thái `INACTIVE`.
- Không để frontend là nơi duy nhất kiểm tra role/rule.
- Không commit `.env`, `node_modules`, `target`, `dist`.
