import "server-only";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { UnauthorizedError, ForbiddenError, AccountSuspendedError } from "@/lib/errors";

export type SessionUser = {
  id: string;
  role: "USER" | "ADMIN";
  name?: string | null;
  email?: string | null;
};

/**
 * Throws if there's no signed-in, ACTIVE user. Use at the top of any
 * service call that touches user data.
 *
 * The session JWT caches `role` at login time and isn't re-issued until it
 * expires (session.maxAge = 30 days) or the user signs in again. Trusting
 * that cached value here would mean a suspension or a role change (either
 * direction — granting *or revoking* admin) doesn't take effect until the
 * old token expires, even though every mutating call in the app funnels
 * through this function. So this does one fresh DB read per call — the
 * same trade digestible at layout-load time (see session.ts) applied
 * everywhere financial/admin mutations happen, not just page navigation.
 */
export async function requireUser(): Promise<SessionUser> {
  const session = await auth();
  if (!session?.user) throw new UnauthorizedError();

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { status: true, role: true },
  });
  if (!dbUser) throw new UnauthorizedError();
  if (dbUser.status !== "ACTIVE") throw new AccountSuspendedError();

  return { ...session.user, role: dbUser.role };
}

/** Throws if there's no signed-in, ACTIVE ADMIN. Use at the top of any admin-only service call. */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "ADMIN") throw new ForbiddenError("Admin access required.");
  return user;
}

/** Throws unless the acting user owns the resource or is an admin. */
export function assertOwnerOrAdmin(user: SessionUser, ownerId: string) {
  if (user.role === "ADMIN") return;
  if (user.id !== ownerId) throw new ForbiddenError();
}
