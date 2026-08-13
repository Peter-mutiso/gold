"use server";

import { revalidatePath } from "next/cache";
import { runAction } from "@/lib/actions/shared";
import { markNotificationRead, markAllNotificationsRead } from "@/lib/services/notificationService";

function revalidateNotifications() {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/notifications");
  revalidatePath("/admin");
}

export async function markNotificationReadAction(notificationId: string) {
  const result = await runAction(() => markNotificationRead(notificationId));
  if ("success" in result) revalidateNotifications();
  return result;
}

export async function markAllNotificationsReadAction() {
  const result = await runAction(() => markAllNotificationsRead());
  if ("success" in result) revalidateNotifications();
  return result;
}
