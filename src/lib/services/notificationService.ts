import "server-only";
import { prisma } from "@/lib/prisma";
import { requireUser, requireAdmin } from "@/lib/authz";
import { NotFoundError } from "@/lib/errors";
import type { NotificationType, Prisma } from "@/generated/prisma/client";

/** Internal helper used by other services — not user-invoked directly. */
export async function notify(params: {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  metadata?: Prisma.InputJsonValue;
  client?: Prisma.TransactionClient;
}) {
  const db = params.client ?? prisma;
  return db.notification.create({
    data: {
      userId: params.userId,
      type: params.type,
      title: params.title,
      message: params.message,
      metadata: params.metadata,
    },
  });
}

export async function listMyNotifications(params: { take?: number } = {}) {
  const user = await requireUser();
  return prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: params.take ?? 20,
  });
}

export async function countMyUnreadNotifications() {
  const user = await requireUser();
  return prisma.notification.count({ where: { userId: user.id, isRead: false } });
}

export async function markNotificationRead(notificationId: string) {
  const user = await requireUser();
  const notification = await prisma.notification.findUnique({ where: { id: notificationId } });
  if (!notification || notification.userId !== user.id) throw new NotFoundError("Notification not found.");

  return prisma.notification.update({
    where: { id: notificationId },
    data: { isRead: true },
  });
}

export async function markAllNotificationsRead() {
  const user = await requireUser();
  await prisma.notification.updateMany({
    where: { userId: user.id, isRead: false },
    data: { isRead: true },
  });
}

/** Admin: every notification sent across the platform — read-only, for auditing what users were told and when. */
export async function listAllNotifications(
  params: { type?: NotificationType; search?: string; userId?: string; take?: number } = {},
) {
  await requireAdmin();

  const where: Prisma.NotificationWhereInput = {
    type: params.type,
    userId: params.userId,
    ...(params.search
      ? {
          OR: [
            { title: { contains: params.search, mode: "insensitive" } },
            { message: { contains: params.search, mode: "insensitive" } },
            { user: { name: { contains: params.search, mode: "insensitive" } } },
            { user: { email: { contains: params.search, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  return prisma.notification.findMany({
    where,
    include: { user: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: "desc" },
    take: params.take ?? 100,
  });
}
