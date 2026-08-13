"use server";

import { runAction } from "@/lib/actions/shared";
import { registerUser, requestPasswordReset, resetPassword } from "@/lib/services/authService";
import type { RegisterInput, ForgotPasswordInput, ResetPasswordInput } from "@/lib/validations/auth";

export async function registerAction(input: RegisterInput) {
  return runAction(() => registerUser(input));
}

export async function requestPasswordResetAction(input: ForgotPasswordInput) {
  return runAction(() => requestPasswordReset(input));
}

export async function resetPasswordAction(input: ResetPasswordInput) {
  return runAction(() => resetPassword(input));
}
