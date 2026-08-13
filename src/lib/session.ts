import "server-only";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * Route-guard helper for layouts. Unlike authz.ts's requireUser/requireAdmin
 * (which trust the JWT-cached role for speed, used on every service call),
 * this does one fresh DB check per top-level navigation so a suspension
 * takes effect immediately rather than waiting for the session to expire.
 */
export async function requireActiveSession(requiredRole?: "ADMIN") {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { status: true },
  });

  if (!dbUser || dbUser.status !== "ACTIVE") {
    redirect("/login?error=account_suspended");
  }

  if (requiredRole && session.user.role !== requiredRole) {
    redirect("/dashboard");
  }

  return session;
}
