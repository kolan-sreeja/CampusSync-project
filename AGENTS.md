# AGENTS.md

File này là quy ước chung cho AI agent và thành viên khi làm việc trong repo `campus-booking-system`.

## Việc bắt buộc trước khi code

1. Đọc `.agent/campus-booking-skill.md`.
2. Đọc `PROJECT_PROGRESS.md` để biết task code, scope, branch và trạng thái.
3. Đọc tài liệu private liên quan ở các folder ngang cấp repo:
   - `../BD`
   - `../tai-lieu-api`
   - `../tai-lieu-database`
   - `../design`
   - `../develop-guide`
4. Nếu thiếu tài liệu private cần cho task, dừng lại và yêu cầu sync tài liệu trước khi implement.

## Cấu trúc trách nhiệm

- `frontend/`: React/Vite UI, route guard, AppShell, page component.
- `backend/`: Spring Boot REST API, auth, business service, repository, migration.
- `database/`: ghi chú database trong repo.
- `.agent/`: skill chung cho AI agent.
- `.claude/`: hướng dẫn Claude trỏ về skill chung.
- `PROJECT_PROGRESS.md`: nguồn theo dõi tiến độ team.

## Quy ước branch

Tạo branch từ `develop`, không làm trực tiếp trên `main`.

Format:

```text
<type>/<scope>-<task-code>-<short-name>
```

Ví dụ:

```text
feature/fe-u03-room-search
feature/be-be07-student-bookings
feature/full-u05-create-booking
docs/common-readme-agents
```

Scope:

- `fe`: chỉ frontend
- `be`: chỉ backend
- `db`: migration/schema
- `full`: cả FE/BE hoặc end-to-end feature
- `docs`: tài liệu

## Quy ước commit/PR

- Commit message dùng kiểu ngắn gọn: `feat: ...`, `fix: ...`, `docs: ...`, `refactor: ...`, `chore: ...`.
- PR hướng về `develop`.
- Trước PR, chạy test/build phù hợp với phần đã sửa.
- Nếu cập nhật task, chỉnh `PROJECT_PROGRESS.md`.

## Quy ước môi trường

- Luôn tạo env từ file mẫu:

```powershell
Copy-Item .env.example .env
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
```

- Không commit `.env`, `.env.local`, `node_modules`, `dist`, `target` hoặc file build phát sinh.
- Env thật hoặc env nội bộ truyền riêng ngoài git.
- Tách rõ phạm vi env:
  - Root `.env`: chỉ dành cho Docker Compose/root stack.
  - `backend/.env`: chỉ dành cho backend local.
  - `frontend/.env`: chỉ dành cho frontend local.
- Không làm frontend/backend đọc chéo root `.env` để tránh trùng biến khó hiểu.

## Quy ước code chung

- Implement đúng scope task, không tự thêm chức năng lớn ngoài BD.
- Text UI dùng tiếng Việt có dấu.
- API response dùng `camelCase`.
- Database table/column dùng `snake_case`.
- Không hardcode host backend trong frontend.
- Không hardcode dữ liệu nghiệp vụ trong service/controller để thay cho database.
- Không sửa migration cũ đã share; tạo migration mới.

## Auth/session

- Access token gửi bằng `Authorization: Bearer <token>`.
- Refresh token chỉ nằm trong HttpOnly cookie `refresh_token`.
- Frontend không lưu token trong `localStorage` hoặc `sessionStorage`.
- Backend là nơi kiểm tra quyền thật; frontend chỉ dùng role để điều hướng/ẩn UI.

## Khi làm frontend

Đọc thêm `frontend/AGENTS.md`.

Tóm tắt:

- Bám `../design/01-screen-map.md`, `../design/02-design-corrections.md` và folder design của màn.
- Mỗi route có page component riêng.
- AppShell/layout không chứa business logic của page.
- Chạy `npm run lint` và `npm run build`.

## Khi làm backend

Đọc thêm `backend/AGENTS.md`.

Tóm tắt:

- Controller mỏng.
- Business rule nằm trong service.
- Repository chỉ truy cập dữ liệu.
- DTO kiểm soát request/response.
- Schema thay đổi bằng Flyway migration.
- Chạy `.\mvnw.cmd -q -DskipTests package`.

## Điều tránh tuyệt đối

- Không reset/revert thay đổi của người khác nếu không được yêu cầu.
- Không push trực tiếp `main`.
- Không để frontend là nơi duy nhất kiểm tra role hoặc business rule.
- Không commit secret, token, password thật hoặc file env thật.
