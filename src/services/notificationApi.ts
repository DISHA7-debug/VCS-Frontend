import { apiClient } from "../lib/apiClient";
import { V1_API_PREFIX } from "../lib/env";
import type { NotificationDto, NotificationsListResponse } from "../types/api";

export async function listNotifications(params?: {
  unreadOnly?: boolean;
  cursor?: string;
  limit?: number;
}): Promise<NotificationsListResponse> {
  const { data } = await apiClient.get<NotificationsListResponse>(
    `${V1_API_PREFIX}/notifications`,
    { params }
  );
  return data;
}

export async function markNotificationRead(id: string): Promise<NotificationDto> {
  const { data } = await apiClient.patch<{ notification: NotificationDto }>(
    `${V1_API_PREFIX}/notifications/${encodeURIComponent(id)}/read`
  );
  return data.notification;
}

export async function markAllNotificationsRead(): Promise<{ updatedCount: number }> {
  const { data } = await apiClient.post<{ updatedCount: number }>(
    `${V1_API_PREFIX}/notifications/read-all`
  );
  return data;
}
