import { auth } from "@/lib/auth";
import {
  listMyNotifications,
  countMyUnreadNotifications,
} from "@/lib/services/notificationService";
import { NotificationBellClient } from "@/components/layout/notification-bell-client";

export async function NotificationBell() {
  const session = await auth();
  const notifications = await listMyNotifications({ take: 10 });
  const unreadCount = await countMyUnreadNotifications();

  return (
    <NotificationBellClient
      unreadCount={unreadCount}
      viewAllHref={session?.user.role === "ADMIN" ? undefined : "/dashboard/notifications"}
      notifications={notifications.map((n) => ({
        id: n.id,
        title: n.title,
        message: n.message,
        isRead: n.isRead,
        createdAt: n.createdAt.toISOString(),
      }))}
    />
  );
}
