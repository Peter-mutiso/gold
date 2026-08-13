"use server";

import { revalidatePath } from "next/cache";
import { runAction } from "@/lib/actions/shared";
import { updateUserRole, updateUserStatus, updateKycStatus } from "@/lib/services/userService";
import type { z } from "zod";
import type {
  updateUserRoleSchema,
  updateUserStatusSchema,
  updateKycStatusSchema,
} from "@/lib/validations/user";

function revalidateUserSurfaces(userId: string) {
  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${userId}`);
}

export async function updateUserRoleAction(input: z.infer<typeof updateUserRoleSchema>) {
  const result = await runAction(() => updateUserRole(input));
  if ("success" in result) revalidateUserSurfaces(input.userId);
  return result;
}

export async function updateUserStatusAction(input: z.infer<typeof updateUserStatusSchema>) {
  const result = await runAction(() => updateUserStatus(input));
  if ("success" in result) revalidateUserSurfaces(input.userId);
  return result;
}

export async function updateKycStatusAction(input: z.infer<typeof updateKycStatusSchema>) {
  const result = await runAction(() => updateKycStatus(input));
  if ("success" in result) revalidateUserSurfaces(input.userId);
  return result;
}
