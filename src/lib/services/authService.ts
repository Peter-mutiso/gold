import "server-only";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { ConflictError } from "@/lib/errors";
import { emailService } from "@/lib/services/emailService";
import { checkRateLimit } from "@/lib/rateLimit";
import {
  registerSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  type RegisterInput,
  type ForgotPasswordInput,
  type ResetPasswordInput,
} from "@/lib/validations/auth";

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

// Registration and reset-request have no pre-existing "account" identity to
// key a limiter by the way login does, so these fall back to the caller's
// IP (best-effort — see rateLimit.ts for why this whole module is a
// single-instance stopgap, not a production-grade limiter).
const REGISTER_LIMIT = 10;
const REGISTER_WINDOW_MS = 60 * 60 * 1000;
const RESET_REQUEST_LIMIT = 5;
const RESET_REQUEST_WINDOW_MS = 15 * 60 * 1000;

async function getClientIp(): Promise<string> {
  const h = await headers();
  const forwardedFor = h.get("x-forwarded-for");
  if (forwardedFor) return forwardedFor.split(",")[0].trim();
  return h.get("x-real-ip") ?? "unknown";
}

function hashToken(rawToken: string) {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export async function registerUser(input: RegisterInput) {
  const data = registerSchema.parse(input);

  const ip = await getClientIp();
  const { allowed } = checkRateLimit(`register:${ip}`, REGISTER_LIMIT, REGISTER_WINDOW_MS);
  if (!allowed) throw new ConflictError("Too many accounts created from this connection. Please try again later.");

  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) {
    throw new ConflictError("An account with this email already exists.");
  }

  const passwordHash = await bcrypt.hash(data.password, 12);

  const user = await prisma.user.create({
    data: { name: data.name, email: data.email, passwordHash },
  });

  return { id: user.id, email: user.email };
}

/**
 * Always resolves the same way regardless of whether the email matches an
 * account, so the UI can show one generic message and avoid leaking which
 * emails are registered. The actual reset link only ever reaches the
 * console log (see emailService) — never the HTTP response.
 */
export async function requestPasswordReset(input: ForgotPasswordInput) {
  const { email } = forgotPasswordSchema.parse(input);

  // Rate-limited before the user lookup, and still returns the same
  // generic { success: true } either way — a limited request must not be
  // distinguishable from a normal one, or this would itself become an
  // account-enumeration oracle (fewer attempts allowed = this email exists).
  const { allowed } = checkRateLimit(`reset:${email}`, RESET_REQUEST_LIMIT, RESET_REQUEST_WINDOW_MS);
  if (!allowed) return { success: true as const };

  const user = await prisma.user.findUnique({ where: { email } });

  if (user?.passwordHash && user.status === "ACTIVE") {
    const rawToken = crypto.randomBytes(32).toString("hex");

    await prisma.verificationToken.deleteMany({ where: { identifier: email } });
    await prisma.verificationToken.create({
      data: {
        identifier: email,
        token: hashToken(rawToken),
        expires: new Date(Date.now() + RESET_TOKEN_TTL_MS),
      },
    });

    const baseUrl = process.env.AUTH_URL ?? "http://localhost:3000";
    const resetUrl = `${baseUrl}/reset-password?token=${rawToken}`;

    await emailService.sendPasswordResetEmail({ to: email, resetUrl });
  }

  return { success: true as const };
}

export async function resetPassword(input: ResetPasswordInput) {
  const data = resetPasswordSchema.parse(input);
  const hashed = hashToken(data.token);

  const record = await prisma.verificationToken.findUnique({ where: { token: hashed } });

  const invalidTokenMessage = "This reset link is invalid or has expired.";
  if (!record || record.expires < new Date()) {
    if (record) await prisma.verificationToken.delete({ where: { token: hashed } }).catch(() => {});
    throw new ConflictError(invalidTokenMessage);
  }

  const user = await prisma.user.findUnique({ where: { email: record.identifier } });
  if (!user) {
    await prisma.verificationToken.delete({ where: { token: hashed } });
    throw new ConflictError(invalidTokenMessage);
  }

  const passwordHash = await bcrypt.hash(data.password, 12);

  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { passwordHash } }),
    prisma.verificationToken.delete({ where: { token: hashed } }),
  ]);

  return { success: true as const };
}
