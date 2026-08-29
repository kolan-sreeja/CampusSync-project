package app.dto;

import java.util.List;

public record AdminBookingDashboardResponse(
        long pendingBookingCount,
        long availableRoomCount,
        long maintenanceRoomCount,
        long todayApprovedBookingCount,
        List<AdminBookingDashboardMaintenanceRoomResponse> maintenanceRooms,
        List<AdminBookingDashboardConflictAlertResponse> conflictAlerts,
        List<AdminBookingDashboardPendingItemResponse> latestPendingBookings,
        List<AdminBookingDashboardTodayItemResponse> todayBookings
) {
}