# Frontend

Frontend là ứng dụng React/Vite cho UniBooking. Hiện đã có auth flow, route guard theo role và AppShell dùng chung cho Student/Admin.

## Công nghệ

- React 19
- Vite
- ESLint
- CSS thuần theo design token trong `src/index.css` và `src/styles`

## Cấu trúc

```text
frontend/src/
  api/          # Hàm gọi API, không hardcode host backend
  auth/         # Auth context, route guard, route config theo role
  components/   # Component dùng chung hoặc theo feature nhỏ
  layouts/      # AppShell, Sidebar, Header, Footer
  pages/        # Page component theo role/screen
    admin/
    student/
  styles/       # CSS theo khu vực giao diện
  App.jsx       # Custom router hiện tại
  main.jsx
  index.css     # Global tokens, font, reset nhẹ
```

## Chuẩn bị env

Frontend local dùng env riêng trong thư mục `frontend/`. Không đọc root `.env`; root `.env` chỉ dành cho Docker Compose.

Tạo file env local khi đang đứng trong `frontend/`:

```powershell
Copy-Item .env.example .env
```

Bash:

```bash
cp .env.example .env
```

Vite chỉ đọc `frontend/.env` cho dev server local.

| Biến | Ý nghĩa | Mặc định |
| --- | --- | --- |
| `VITE_PORT` | Port dev server | `5173` |
| `VITE_API_HOST` | Host backend cho proxy | `localhost` |
| `VITE_API_PORT` | Port backend local cho proxy | `8080` |

## Chạy local

Chạy backend trước, sau đó:

```bash
cd frontend
npm install
npm run dev
```

Mở `http://localhost:5173`.

Build và lint:

```bash
npm run lint
npm run build
```

## API và session

- Gọi backend bằng đường dẫn tương đối `/api`.
- Không hardcode host hoặc port backend trong component.
- Access token chỉ nằm trong React auth state.
- Refresh token chỉ nằm trong HttpOnly cookie do backend set.
- Không dùng `localStorage` hoặc `sessionStorage` để lưu token.
- Khi app boot/F5, gọi `POST /api/auth/refresh` để khôi phục session.

## Route hiện tại

Public:

- `/login`

Student:

- `/student/dashboard`
- `/student/rooms`
- `/student/bookings`
- `/student/notifications`
- `/student/account`

Admin:

- `/admin/dashboard`
- `/admin/approvals`
- `/admin/rooms`
- `/admin/room-calendar`
- `/admin/history`
- `/admin/users`

Route guard:

- Chưa login vào `/student/*` hoặc `/admin/*` thì về `/login`.
- `STUDENT` vào `/admin/*` thì về `/student/dashboard`.
- `ADMIN` vào `/student/*` thì về `/admin/dashboard`.
- Role lạ/null thì clear session và về `/login`.

## Design convention

- Design chính thức nằm ở `../design`.
- Đọc `../design/01-screen-map.md` để map page với folder design.
- Đọc `../design/02-design-corrections.md` trước khi copy layout từ Stitch.
- `screen.png` là tham chiếu chính; `code.html` dùng để tham khảo spacing/text/token.
- UI text dùng tiếng Việt có dấu.
- Không tạo landing page nếu task là màn nghiệp vụ.
- Font theo Stitch:
  - Body/nav/label: Inter
  - Heading/brand/page title: Manrope

## Component convention

- Mỗi route có page component riêng trong `pages/student` hoặc `pages/admin`.
- AppShell chỉ xử lý layout chung, không chứa logic nghiệp vụ của page.
- API call đặt trong `src/api`, không gọi `fetch` rải rác trong component nếu có thể gom lại.
- Form component tự quản lý validate UI cơ bản, nhưng backend vẫn là nơi kiểm tra nghiệp vụ.
- CSS đặt theo khu vực:
  - `auth.css` cho login/register
  - `layout.css` cho AppShell/sidebar/header/footer/page shell
  - thêm file mới theo feature nếu màn lớn

## Khi implement một màn mới

1. Đọc `.agent/campus-booking-skill.md`.
2. Đọc BD/API/design của màn.
3. Mở page component tương ứng trong `pages/student` hoặc `pages/admin`.
4. Implement UI bám `screen.png`.
5. Kết nối API qua `src/api`.
6. Chạy `npm run lint` và `npm run build`.

## Không làm

- Không nhồi toàn bộ UI vào `App.jsx`.
- Không thêm route mới nếu chưa có trong BD/design/API.
- Không lưu token vào storage phía browser.
- Không dùng màu/font lệch design token nếu không có lý do.
