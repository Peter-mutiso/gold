import "server-only";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/authz";
import type { Prisma } from "@/generated/prisma/client";

/** Writes an audit trail entry for an admin (or system) action. Never throws — logging must not break the calling operation. */
export async function logAudit(params: {
  actorId: string | null;
  action: string;
  targetType?: string;
  targetId?: string;
  metadata?: Prisma.InputJsonValue;
  client?: Prisma.TransactionClient;
}) {
  const db = params.client ?? prisma;
  try {
    await db.auditLog.create({
      data: {
        actorId: params.actorId,
        action: params.action,
        targetType: params.targetType,
        targetId: params.targetId,
        metadata: params.metadata,
      },
    });
  } catch (err) {
    console.error("Failed to write audit log", err);
  }
}

/** Admin-only — the audit trail is itself a sensitive record of administrative actions. */
export async function listAuditLogs(
  params: { search?: string; take?: number; skip?: number } = {},
) {
  await requireAdmin();

  const where: Prisma.AuditLogWhereInput = params.search
    ? {
        OR: [
          { action: { contains: params.search, mode: "insensitive" } },
          { targetType: { contains: params.search, mode: "insensitive" } },
          { targetId: { contains: params.search, mode: "insensitive" } },
          { actor: { name: { contains: params.search, mode: "insensitive" } } },
          { actor: { email: { contains: params.search, mode: "insensitive" } } },
        ],
      }
    : {};

  return prisma.auditLog.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: params.take ?? 100,
    skip: params.skip ?? 0,
    include: { actor: { select: { id: true, name: true, email: true } } },
  });
}
