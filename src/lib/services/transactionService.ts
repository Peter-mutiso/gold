import "server-only";
import { prisma } from "@/lib/prisma";
import { requireUser, requireAdmin } from "@/lib/authz";
import type { Prisma, TransactionType, TransactionStatus } from "@/generated/prisma/client";

export async function listMyTransactions(params: { type?: TransactionType; take?: number } = {}) {
  const user = await requireUser();
  return prisma.transaction.findMany({
    where: { userId: user.id, type: params.type },
    orderBy: { createdAt: "desc" },
    take: params.take ?? 100,
  });
}

export async function listAllTransactions(
  params: {
    type?: TransactionType;
    status?: TransactionStatus;
    search?: string;
    userId?: string;
    take?: number;
  } = {},
) {
  await requireAdmin();

  const where: Prisma.TransactionWhereInput = {
    type: params.type,
    status: params.status,
    userId: params.userId,
    ...(params.search
      ? {
          OR: [
            { user: { name: { contains: params.search, mode: "insensitive" } } },
            { user: { email: { contains: params.search, mode: "insensitive" } } },
            { note: { contains: params.search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  return prisma.transaction.findMany({
    where,
    include: { user: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: "desc" },
    take: params.take ?? 100,
  });
}
