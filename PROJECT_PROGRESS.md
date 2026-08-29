# Project Progress

File này dùng để quản lý tiến độ chính thức trong source code. Mỗi thành viên khi nhận việc, tạo nhánh, mở PR hoặc hoàn thành task cần cập nhật file này để cả nhóm nhìn được trạng thái chung.

> Cập nhật chốt: sản phẩm đã hoàn thiện và đang chạy thật tại `https://unibooking.hinadau.vip`. Phần lớn tiến độ trong lúc dev không được ghi lại kịp (nhiều task để `Actual = 0h`), bảng dưới đã được rà soát lại theo đúng hiện trạng source code.

## Tổng Quan

| Hạng mục                              | Tiến độ | Trạng thái                                                                       |
| ------------------------------------- | ------: | -------------------------------------------------------------------------------- |
| Tài liệu BD/API/DB/Design             |    100% | Done                                                                             |
| Database migration và backup bàn giao |    100% | Done                                                                             |
| Backend API                           |    100% | Toàn bộ API đã triển khai và chạy thật (auth, room, booking, admin, notification) |
| Frontend UI                           |    100% | 8 màn Student + 8 màn Admin đã hoàn thiện                                         |
| Tích hợp FE/BE                        |    100% | Student flow và Admin flow chạy end-to-end trên site demo                         |
| Triển khai (Docker + VPS + CI/CD)     |    100% | Deploy thật lên VPS, CI/CD tự động + thông báo Discord                            |
| Kiểm thử và demo                      |     80% | Đã test thủ công toàn bộ luồng; chưa có unit test tự động; demo script đang chuẩn bị |

Tiến độ tổng tham khảo: `~95%` — sản phẩm chạy được, còn lại là unit test tự động và hoàn thiện kịch bản demo 5 phút.

## Phân Công Thành Viên

| Thành viên       | Handle   | Vai trò chính                                                                                          |
| ---------------- | -------- | ------------------------------------------------------------------------------------------------------ |
| Ngô Quốc Việt    | `Viet`   | Trưởng nhóm. Dựng source base, lập kế hoạch, phân chia công việc và hướng dẫn cả nhóm. Code phần tài liệu, database, auth + Spring Security/JWT, app shell + route guard, tích hợp auth. |
| Đỗ Mạnh Duy      | `Duy`    | Code chính phần backend: entity/repository, room API, student booking API, admin booking/room API, notification API. |
| Ngô Thị Mai      | `maimai` | Code chính phần frontend: common components và toàn bộ màn Student + Admin.                            |
| Phạm Thị Hòa     | `Hoa`    | Đề xuất ý tưởng đề tài. Kiểm thử chính (test thủ công toàn bộ luồng) và đưa feedback. Được cả nhóm hướng dẫn cách đọc hiểu và áp dụng code. |

## Quy Ước Trạng Thái

| Status        | Ý nghĩa                            |
| ------------- | ---------------------------------- |
| `TODO`        | Chưa bắt đầu                       |
| `IN_PROGRESS` | Đang làm trên một branch cụ thể    |
| `REVIEW`      | Đã push và đang chờ review/merge   |
| `DONE`        | Đã merge hoặc đã chốt trong source |
| `BLOCKED`     | Bị chặn, cần ghi rõ lý do          |

## Quy Ước Branch

Mỗi task nên có một branch riêng, tách từ `develop`.

Format:

```text
<type>/<scope>-<task-code>-<short-name>
```

Trong đó:

| Phần         | Giá trị gợi ý                                       |
| ------------ | --------------------------------------------------- |
| `type`       | `feature`, `fix`, `docs`, `chore`, `refactor`       |
| `scope`      | `fe`, `be`, `db`, `full`, `docs`                    |
| `task-code`  | Mã task trong file này, ví dụ `u03`, `be04`, `db02` |
| `short-name` | Tên ngắn không dấu                                  |

Ví dụ:

```text
feature/fe-u03-room-search
feature/be-be04-booking-create
feature/full-u05-create-booking
fix/fe-u02-dashboard-layout
docs/docs02-update-api-contract
```

## Quy Ước Khi Nhận Task

1. Chọn task trong bảng dưới.
2. Điền `Owner`.
3. Đổi `Status` thành `IN_PROGRESS`.
4. Tạo branch theo quy ước.
5. Điền tên branch vào cột `Branch`.
6. Khi push PR, đổi `Status` thành `REVIEW`.
7. Khi merge xong, đổi `Status` thành `DONE` và cập nhật `Actual`.

Không làm chung nhiều task không liên quan trong một branch.

## Task List

### 1. Setup / Docs / Database

| Code     | Task                                                                                               | Owner | Branch                            | Status | Estimate | Actual | Progress |
| -------- | -------------------------------------------------------------------------------------------------- | ----- | --------------------------------- | ------ | -------: | -----: | -------: |
| DOCS-01  | Chuẩn hóa BD, API doc, database doc, design map                                                    | Viet  | `docs/docs01-standardize-docs`    | DONE   |       6h |     6h |     100% |
| DOCS-02  | Gom flow vào BD và bỏ tài liệu nháp                                                                | Viet  | `docs/docs02-finalize-bd-flow`    | DONE   |       1h |     1h |     100% |
| DOCS-03  | Chuẩn hóa README/AGENTS/develop-guide và tách env/backup bàn giao ra ngoài repo                    | Viet  | `develop`                         | DONE   |       2h |     2h |     100% |
| DB-01    | Tạo schema chính: roles, users, room_types, rooms, bookings, booking_status_history, notifications | Viet  | `feature/db-db01-booking-schema`  | DONE   |       3h |     3h |     100% |
| DB-02    | Tạo backup database bàn giao: role, loại phòng và 2 tài khoản chuẩn                                | Viet  | `feature/db-db02-database-backup` | DONE   |       2h |     2h |     100% |
| SETUP-01 | Kiểm tra Docker Compose chạy db/backend và health check                                            | Viet  | `chore/setup01-verify-docker`     | DONE   |       1h |     1h |     100% |

### 2. Backend Core

| Code  | Task                                                                          | Owner | Branch                                  | Status | Estimate | Actual | Progress |
| ----- | ----------------------------------------------------------------------------- | ----- | --------------------------------------- | ------ | -------: | -----: | -------: |
| BE-01 | Tạo entity/repository cho Role và User                                        | Viet  | `feature/full-be04-fe01-auth-app-shell` | DONE   |       2h |     2h |     100% |
| BE-02 | Cập nhật Room entity và tạo RoomType entity/repository theo schema mới        | Duy   | `feature/be-phase1-entity-foundation`   | DONE   |       2h |     2h |     100% |
| BE-03 | Tạo entity/repository cho Booking, BookingStatusHistory, Notification         | Duy   | `feature/be-phase1-entity-foundation`   | DONE   |       4h |     4h |     100% |
| BE-04 | Implement auth register/login/refresh/logout/me                               | Viet  | `feature/full-be04-fe01-auth-app-shell` | DONE   |       8h |     8h |     100% |
| BE-05 | Thiết lập Spring Security/JWT và nền tảng phân quyền role STUDENT/ADMIN       | Viet  | `feature/full-be04-fe01-auth-app-shell` | DONE   |       4h |     3h |     100% |
| BE-06 | Implement room APIs: list/detail/schedule/room-types                          | Duy   | `feature/be-be06-room-apis`             | DONE   |       6h |     6h |     100% |
| BE-07 | Implement student booking APIs: create/my/detail/cancel                       | Duy   | `feature/be-be07-student-booking-apis`  | DONE   |       8h |     8h |     100% |
| BE-08 | Implement admin booking APIs: dashboard/pending/detail/approve/reject/history | Duy   | `feature/be-be08-admin-booking-apis`    | DONE   |      10h |    10h |     100% |
| BE-09 | Implement admin room APIs: list/create/update/status/schedule                 | Duy   | `feature/be-be09-admin-room-apis`       | DONE   |       7h |     7h |     100% |
| BE-10 | Implement notification APIs: my/read                                          | Duy   | `feature/be-be10-notification-apis`     | DONE   |       3h |     3h |     100% |
| BE-11 | Kiểm thử business rules trong service (test thủ công các luồng nghiệp vụ)     | Hoa   | `develop`                               | DONE   |       5h |     5h |     100% |

> Ghi chú BE-11: các ràng buộc nghiệp vụ (giới hạn 4 giờ, quota 3 booking/tuần, chống trùng lịch, kiểm tra sức chứa, phân quyền role) đã được Hòa kiểm thử thủ công trên cả môi trường local và site demo. Unit test tự động (JUnit) chưa viết — xem mục Hướng Phát Triển.

### 3. Frontend Common

| Code  | Task                                                                     | Owner  | Branch                                  | Status | Estimate | Actual | Progress |
| ----- | ------------------------------------------------------------------------ | ------ | --------------------------------------- | ------ | -------: | -----: | -------: |
| FE-01 | Setup layout shell, sidebar, topbar, route structure                     | Viet   | `feature/full-be04-fe01-auth-app-shell` | DONE   |       5h |     5h |     100% |
| FE-02 | Setup API client, auth store, refresh token flow khi F5                  | Viet   | `feature/full-be04-fe01-auth-app-shell` | DONE   |       6h |     5h |     100% |
| FE-03 | Tạo common components: button, input, select, table, badge, modal, toast | maimai | `feature/fe-fe03-common-components`     | DONE   |       8h |     8h |     100% |
| FE-04 | Route guard theo role STUDENT/ADMIN                                      | Viet   | `feature/full-be04-fe01-auth-app-shell` | DONE   |       3h |     3h |     100% |

### 4. Frontend Student Site

| Code | Task                       | Owner  | Branch                                  | Status | Estimate | Actual | Progress |
| ---- | -------------------------- | ------ | --------------------------------------- | ------ | -------: | -----: | -------: |
| U-01 | Đăng nhập / Đăng ký        | Viet   | `feature/full-be04-fe01-auth-app-shell` | DONE   |       5h |     5h |     100% |
| U-02 | Tổng quan sinh viên        | maimai | `feature/fe-u02-student-dashboard`      | DONE   |       5h |     5h |     100% |
| U-03 | Tìm phòng trống            | maimai | `feature/fe-u03-room-search`            | DONE   |       6h |     6h |     100% |
| U-04 | Chi tiết phòng             | maimai | `feature/fe-u04-room-detail`            | DONE   |       5h |     5h |     100% |
| U-05 | Tạo yêu cầu đặt phòng      | maimai | `feature/fe-u05-create-booking-request` | DONE   |       7h |     7h |     100% |
| U-06 | Lịch đặt của tôi           | maimai | `feature/fe-u06-my-bookings`            | DONE   |       5h |     5h |     100% |
| U-07 | Chi tiết yêu cầu đặt phòng | maimai | `feature/fe-u07-booking-detail`         | DONE   |       5h |     5h |     100% |
| U-08 | Thông báo                  | maimai | `feature/fe-u08-notifications`          | DONE   |       3h |     3h |     100% |
| U-09 | Tài khoản                  | maimai | `feature/fe-u09-student-account`        | DONE   |       3h |     3h |     100% |

### 5. Frontend Admin Site

| Code | Task                    | Owner  | Branch                            | Status | Estimate | Actual | Progress |
| ---- | ----------------------- | ------ | --------------------------------- | ------ | -------: | -----: | -------: |
| A-01 | Tổng quan quản trị      | maimai | `feature/fe-a01-admin-dashboard`  | DONE   |       5h |     5h |     100% |
| A-02 | Hàng đợi duyệt          | maimai | `feature/fe-a02-approval-queue`   | DONE   |       6h |     6h |     100% |
| A-03 | Chi tiết duyệt yêu cầu  | maimai | `feature/fe-a03-approval-detail`  | DONE   |       7h |     7h |     100% |
| A-04 | Quản lý phòng           | maimai | `feature/fe-a04-room-management`  | DONE   |       5h |     5h |     100% |
| A-05 | Thêm / Sửa phòng        | maimai | `feature/fe-a04-room-management`  | DONE   |       5h |     5h |     100% |
| A-06 | Lịch phòng              | maimai | `feature/fe-a06-room-calendar`    | DONE   |       7h |     7h |     100% |
| A-07 | Lịch sử đặt phòng       | maimai | `feature/fe-a07-booking-history`  | DONE   |       4h |     4h |     100% |
| A-08 | Người dùng / Nhóm / CLB | maimai | `feature/fe-a08-admin-users`      | DONE   |       5h |     5h |     100% |

### 6. Integration / Deploy / Demo

| Code     | Task                                                  | Owner  | Branch                                  | Status      | Estimate | Actual | Progress |
| -------- | ----------------------------------------------------- | ------ | --------------------------------------- | ----------- | -------: | -----: | -------: |
| INT-01   | Kết nối login/register/session thật với backend       | Viet   | `feature/full-be04-fe01-auth-app-shell` | DONE        |       4h |     4h |     100% |
| INT-02   | Kết nối student booking flow end-to-end               | maimai | `develop`                               | DONE        |       8h |     8h |     100% |
| INT-03   | Kết nối admin approval flow end-to-end                | maimai | `develop`                               | DONE        |       8h |     8h |     100% |
| DEPLOY-01 | Thuê VPS, dựng Docker stack, cấu hình domain demo    | Viet   | `develop`                               | DONE        |       4h |     4h |     100% |
| DEPLOY-02 | CI/CD GitHub Actions tự deploy + thông báo Discord   | Viet   | `develop`                               | DONE        |       3h |     3h |     100% |
| TEST-01  | Smoke test Docker full stack                          | Hoa    | `develop`                               | DONE        |       3h |     3h |     100% |
| TEST-02  | Chuẩn bị demo script 5 phút                           | Viet   |                                         | IN_PROGRESS |       3h |     1h |      40% |

## Triển Khai và Vận Hành

- Sản phẩm được deploy lên **VPS (gói free của Google Cloud)** bằng Docker Compose (db PostgreSQL 16 + backend Spring Boot + frontend Nginx).
- Có **CI/CD bằng GitHub Actions**: mỗi lần push lên `develop` sẽ tự build lại và deploy, kèm **thông báo trạng thái qua Discord** (bắt đầu / thành công / thất bại).
- Site demo: `https://unibooking.hinadau.vip`.
- Tài khoản test (restore từ `ban-giao-noi-bo/backup-database/unibooking_backup.sql`):
  - Admin: `admin.group1@ptit.edu.vn` / `group1.oop`
  - Sinh viên: `student.nguyen@ptit.edu.vn` / `student.nguyen`
- Tài liệu ngoài phần coding (BD, kế hoạch, ghi chú) được nhóm lưu và đồng bộ trên **Google Drive**.
- Cả nhóm hoàn thành bài trong khoảng **3 tuần**, phối hợp ăn ý và **dùng AI agent để đẩy nhanh tiến độ**.

## Hướng Phát Triển

- Viết **unit test tự động (JUnit)** cho các business rule trong service (hiện đang test thủ công).
- Hoàn thiện kịch bản demo 5 phút (TEST-02).
- Bổ sung kiểm thử tích hợp tự động cho các luồng chính.

## Ghi Chú Bàn Giao

- Khi làm task frontend, đọc `../BD`, `../tai-lieu-api`, `../design` trước.
- Khi làm task backend, đọc `../BD`, `../tai-lieu-api`, `../tai-lieu-database` trước.
- Khi làm full feature, đọc đủ BD, API, DB, design và flow trong `../BD/06-business-flow.md`.
- Nếu tài liệu private được đồng bộ từ Google Drive, đặt các folder tài liệu ngang cấp với repo `campus-booking-system`.
