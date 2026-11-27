import { backendFetch } from "@/lib/api-client";
import { SessionExpiredError, extractErrorMessage } from "@/lib/api-error";
import type { NotificationItem } from "@/lib/types";

async function notificationsRequest(path: string, token: string, init?: RequestInit): Promise<Response> {
  const response = await backendFetch(`/api/v1/notifications${path}`, token, init);
  if (response.status === 401) {
    throw new SessionExpiredError();
  }
  if (!response.ok) {
    throw new Error(await extractErrorMessage(response));
  }
  return response;
}

export async function getMyNotifications(token: string, unreadOnly = false): Promise<NotificationItem[]> {
  const response = await notificationsRequest(unreadOnly ? "?unreadOnly=true" : "", token);
  return response.json();
}

export async function getUnreadNotificationCount(token: string): Promise<number> {
  const response = await notificationsRequest("/unread-count", token);
  const data: { count: number } = await response.json();
  return data.count;
}

export async function markAllNotificationsRead(token: string): Promise<void> {
  await notificationsRequest("/read-all", token, { method: "POST" });
}

export async function markNotificationRead(token: string, id: number): Promise<void> {
  await notificationsRequest(`/${id}/read`, token, { method: "POST" });
}

// Marks as read the unread notifications about one maintenance request (they carry { "requestId": 12 } in `data`), because the
// person has now opened that request. Never throws: a failure here must not stop the page from showing.
export async function markRequestNotificationsRead(token: string, requestId: number): Promise<void> {
  try {
    const unread = await getMyNotifications(token, true);
    const about = unread.filter((item) => {
      try {
        return Number(JSON.parse(item.data ?? "{}").requestId) === requestId;
      } catch {
        return false;
      }
    });
    await Promise.all(about.map((item) => markNotificationRead(token, item.id)));
  } catch {
    // The bell simply keeps its count until the person marks them read.
  }
}
