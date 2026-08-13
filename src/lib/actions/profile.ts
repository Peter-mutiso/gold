"use server";

import { revalidatePath } from "next/cache";
import { runAction } from "@/lib/actions/shared";
import { updateMyProfile } from "@/lib/services/profileService";
import type { UpdateProfileInput } from "@/lib/validations/profile";

export async function updateProfileAction(input: UpdateProfileInput) {
  const result = await runAction(() => updateMyProfile(input));
  if ("success" in result) {
    revalidatePath("/dashboard/profile");
  }
  return result;
}
