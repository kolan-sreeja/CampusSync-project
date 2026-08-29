export const STUDENT_DASHBOARD = '/student/dashboard'
export const STUDENT_ROOM_DETAIL = '/student/rooms/:roomId'
export const STUDENT_CREATE_BOOKING = '/student/bookings/new'
export const STUDENT_BOOKING_DETAIL = '/student/bookings/:bookingId'
export const ADMIN_DASHBOARD = '/admin/dashboard'
export const ADMIN_BOOKING_DETAIL = '/admin/bookings/:bookingId'
export const ADMIN_CREATE_ROOM = '/admin/rooms/new'
export const ADMIN_EDIT_ROOM = '/admin/rooms/:roomId/edit'
export const LOGIN_PATH = '/login'

export const STUDENT_ROUTES = [
  {
    path: STUDENT_DASHBOARD,
    role: 'STUDENT',
    title: 'Tổng quan sinh viên',
    label: 'Tổng quan',
    icon: 'dashboard',
  },
  {
    path: '/student/rooms',
    role: 'STUDENT',
    title: 'Tìm phòng',
    label: 'Tìm phòng',
    icon: 'search_check',
  },
  {
    path: '/student/bookings',
    role: 'STUDENT',
    title: 'Lịch đặt của tôi',
    label: 'Lịch đặt của tôi',
    icon: 'calendar_month',
  },
  {
    path: '/student/notifications',
    role: 'STUDENT',
    title: 'Thông báo',
    label: 'Thông báo',
    icon: 'notifications',
  },
  {
    path: '/student/account',
    role: 'STUDENT',
    title: 'Tài khoản',
    label: 'Tài khoản',
    icon: 'person',
  },
]

export const STUDENT_HIDDEN_ROUTES = [
  {
    path: STUDENT_ROOM_DETAIL,
    role: 'STUDENT',
    title: 'Chi tiết phòng',
    label: 'Chi tiết phòng',
    icon: 'meeting_room',
    activePath: '/student/rooms',
  },
  {
    path: STUDENT_CREATE_BOOKING,
    role: 'STUDENT',
    title: 'Tạo yêu cầu đặt phòng',
    label: 'Tạo yêu cầu',
    icon: 'add',
    activePath: '/student/rooms',
  },
  {
    path: STUDENT_BOOKING_DETAIL,
    role: 'STUDENT',
    title: 'Chi tiết yêu cầu đặt phòng',
    label: 'Chi tiết booking',
    icon: 'receipt_long',
    activePath: '/student/bookings',
  },
]

export const ADMIN_ROUTES = [
  {
    path: ADMIN_DASHBOARD,
    role: 'ADMIN',
    title: 'Tổng quan quản trị',
    label: 'Tổng quan',
    icon: 'dashboard',
  },
  {
    path: '/admin/approvals',
    role: 'ADMIN',
    title: 'Hàng đợi duyệt',
    label: 'Hàng đợi duyệt',
    icon: 'pending_actions',
  },
  {
    path: '/admin/rooms',
    role: 'ADMIN',
    title: 'Quản lý phòng',
    label: 'Quản lý phòng',
    icon: 'meeting_room',
  },
  {
    path: '/admin/room-calendar',
    role: 'ADMIN',
    title: 'Lịch phòng',
    label: 'Lịch phòng',
    icon: 'calendar_month',
  },
  {
    path: '/admin/history',
    role: 'ADMIN',
    title: 'Lịch sử đặt phòng',
    label: 'Lịch sử đặt phòng',
    icon: 'history',
  },
  {
    path: '/admin/users',
    role: 'ADMIN',
    title: 'Người dùng / Nhóm / CLB',
    label: 'Người dùng / Nhóm / CLB',
    icon: 'groups',
  },
]

export const ADMIN_HIDDEN_ROUTES = [
  {
    path: ADMIN_BOOKING_DETAIL,
    role: 'ADMIN',
    title: 'Chi tiết duyệt yêu cầu',
    label: 'Chi tiết duyệt yêu cầu',
    icon: 'pending_actions',
    activePath: '/admin/approvals',
  },
  {
    path: ADMIN_CREATE_ROOM,
    role: 'ADMIN',
    title: 'Thêm phòng',
    label: 'Thêm phòng',
    icon: 'add',
    activePath: '/admin/rooms',
  },
  {
    path: ADMIN_EDIT_ROOM,
    role: 'ADMIN',
    title: 'Sửa phòng',
    label: 'Sửa phòng',
    icon: 'edit',
    activePath: '/admin/rooms',
  },
]

export const APP_ROUTES = [
  ...STUDENT_ROUTES,
  ...STUDENT_HIDDEN_ROUTES,
  ...ADMIN_ROUTES,
  ...ADMIN_HIDDEN_ROUTES,
]

export function dashboardPathFor(role) {
  if (role === 'STUDENT') {
    return STUDENT_DASHBOARD
  }

  if (role === 'ADMIN') {
    return ADMIN_DASHBOARD
  }

  return LOGIN_PATH
}

export function getRouteConfig(path) {
  return APP_ROUTES.find((route) => route.path === path) || null
}

function matchPath(pattern, path) {
  const cleanPath = path.split('?')[0]
  const patternParts = pattern.split('/').filter(Boolean)
  const pathParts = cleanPath.split('/').filter(Boolean)

  if (patternParts.length !== pathParts.length) {
    return null
  }

  const params = {}

  for (let index = 0; index < patternParts.length; index += 1) {
    const patternPart = patternParts[index]
    const pathPart = pathParts[index]

    if (patternPart.startsWith(':')) {
      params[patternPart.slice(1)] = decodeURIComponent(pathPart)
    } else if (patternPart !== pathPart) {
      return null
    }
  }

  return params
}

export function matchRouteConfig(path) {
  for (const route of APP_ROUTES) {
    const params = matchPath(route.path, path)
    if (params) {
      return { ...route, params }
    }
  }

  return null
}

export function getNavItems(role) {
  if (role === 'STUDENT') {
    return STUDENT_ROUTES
  }

  if (role === 'ADMIN') {
    return ADMIN_ROUTES
  }

  return []
}

export function roleForPath(path) {
  if (path === '/student' || path.startsWith('/student/')) {
    return 'STUDENT'
  }

  if (path === '/admin' || path.startsWith('/admin/')) {
    return 'ADMIN'
  }

  return null
}
