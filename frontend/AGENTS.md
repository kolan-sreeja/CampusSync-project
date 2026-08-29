# Frontend AGENTS.md

Quy ước này áp dụng khi làm việc trong `frontend/`.

## Tài liệu phải đọc

1. `../AGENTS.md`
2. `../.agent/campus-booking-skill.md`
3. `../PROJECT_PROGRESS.md`
4. `../../design/01-screen-map.md`
5. `../../design/02-design-corrections.md`
6. Folder design của màn đang làm, ví dụ `../../design/student-ui/u-03-tim-phong-trong`
7. API doc liên quan trong `../../tai-lieu-api`

Nếu thiếu folder `../../design` hoặc API doc cần thiết, dừng lại và yêu cầu sync tài liệu private.

## Cấu trúc hiện tại

```text
src/
  api/          # API client theo domain
  auth/         # Auth context, guard, route config
  components/   # Component dùng chung hoặc component nhỏ theo feature
  layouts/      # AppShell, Sidebar, Header, Footer
  pages/        # Page component theo route
  styles/       # CSS theo khu vực
```

## Quy ước implement

- Không dồn logic vào `App.jsx`.
- Không gọi `fetch` trực tiếp rải rác trong page nếu có thể gom vào `src/api`.
- Mỗi route có page component riêng trong `pages/student` hoặc `pages/admin`.
- Layout chung để trong `layouts`; nghiệp vụ từng màn để trong page/feature component.
- UI text dùng tiếng Việt có dấu.
- Không tạo landing page cho task nghiệp vụ.
- Không thêm route ngoài BD/design nếu task không yêu cầu.

## Auth/session

- Access token chỉ nằm trong auth state.
- Refresh token chỉ nằm trong HttpOnly cookie do backend set.
- Không dùng `localStorage` hoặc `sessionStorage` để lưu token.
- Khi F5, app dùng `POST /api/auth/refresh`.
- Route guard theo role phải giữ đúng:
  - `STUDENT` chỉ vào `/student/*`
- `ADMIN` chỉ vào `/admin/*`

## Env

- Frontend local chỉ đọc `frontend/.env`.
- Root `.env` chỉ dành cho Docker Compose, không dùng làm env local cho Vite.
- Khi thêm biến frontend mới, cập nhật `frontend/.env.example` và `frontend/README.md`.
- Không hardcode host/port backend trong component.

## Design

- `screen.png` là nguồn tham chiếu chính.
- `code.html` chỉ dùng để tham khảo layout, spacing, text và token.
- Bám font/token hiện có:
  - Inter cho body/nav/label.
  - Manrope cho heading/brand/page title.
- Không tạo palette mới lệch với `src/index.css`.
- Kiểm tra desktop trước, sau đó đảm bảo mobile không vỡ layout.

## Style/CSS

- Global token ở `src/index.css`.
- Auth style ở `src/styles/auth.css`.
- AppShell/layout style ở `src/styles/layout.css`.
- Với màn lớn, có thể tạo file CSS riêng theo feature.
- Tránh inline style trừ trường hợp rất nhỏ và có lý do rõ.

## Lệnh kiểm tra

```bash
npm run lint
npm run build
```

Nếu task chạm auth hoặc routing, smoke test tối thiểu:

- Chưa login vào dashboard thì về `/login`.
- Student login vào student shell.
- Admin login vào admin shell.
- Sai role bị redirect đúng.
- F5 vẫn giữ session.
- Logout hoạt động đúng vị trí theo design.
