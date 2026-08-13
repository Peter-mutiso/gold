import "server-only";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/authz";
import { NotFoundError, ConflictError } from "@/lib/errors";
import {
  updateUserRoleSchema,
  updateUserStatusSchema,
  updateKycStatusSchema,
} from "@/lib/validations/user";
import { logAudit } from "@/lib/services/auditService";
import { notify } from "@/lib/services/notificationService";
import type { z } from "zod";
import type { Prisma, UserRole, UserStatus, KycStatus } from "@/generated/prisma/client";

export async function listUsers(
  params: { search?: string; role?: UserRole; status?: UserStatus; kycStatus?: KycStatus; take?: number } = {},
) {
  await requireAdmin();

  const where: Prisma.UserWhereInput = {
    role: params.role,
    status: params.status,
    kycStatus: params.kycStatus,
    ...(params.search
      ? {
          OR: [
            { name: { contains: params.search, mode: "insensitive" } },
            { email: { contains: params.search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  return prisma.user.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: params.take ?? 100,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      kycStatus: true,
      createdAt: true,
    },
  });
}

export async function getUserById(id: string) {
  await requireAdmin();
  const user = await prisma.user.findUnique({
    where: { id },
    include: { profile: true, wallets: true },
    omit: { passwordHash: true },
  });
  if (!user) throw new NotFoundError("User not found.");
  return user;
}

export async function updateUserRole(input: z.infer<typeof updateUserRoleSchema>) {
  const admin = await requireAdmin();
  const data = updateUserRoleSchema.parse(input);

  if (data.userId === admin.id && data.role !== "ADMIN") {
    throw new ConflictError("You can't remove your own admin access.");
  }

  const user = await prisma.user.update({ where: { id: data.userId }, data: { role: data.role } });

  await logAudit({
    actorId: admin.id,
    action: "user.role.update",
    targetType: "User",
    targetId: user.id,
    metadata: { role: data.role },
  });

  return user;
}

export async function updateUserStatus(input: z.infer<typeof updateUserStatusSchema>) {
  const admin = await requireAdmin();
  const data = updateUserStatusSchema.parse(input);

  if (data.userId === admin.id && data.status !== "ACTIVE") {
    throw new ConflictError("You can't suspend your own account.");
  }

  const user = await prisma.user.update({ where: { id: data.userId }, data: { status: data.status } });

  await logAudit({
    actorId: admin.id,
    action: "user.status.update",
    targetType: "User",
    targetId: user.id,
    metadata: { status: data.status },
  });

  await notify({
    userId: user.id,
    type: "SYSTEM",
    title: data.status === "SUSPENDED" ? "Account suspended" : "Account reactivated",
    message:
      data.status === "SUSPENDED"
        ? "Your account has been suspended by an administrator."
        : "Your account has been reactivated.",
  });

  return user;
}

export async function updateKycStatus(input: z.infer<typeof updateKycStatusSchema>) {
  const admin = await requireAdmin();
  const data = updateKycStatusSchema.parse(input);

  const user = await prisma.user.update({
    where: { id: data.userId },
    data: { kycStatus: data.kycStatus },
  });

  await logAudit({
    actorId: admin.id,
    action: "user.kyc.update",
    targetType: "User",
    targetId: user.id,
    metadata: { kycStatus: data.kycStatus },
  });

  await notify({
    userId: user.id,
    type: "KYC",
    title: "KYC status updated",
    message: `Your KYC status is now ${data.kycStatus.replaceAll("_", " ").toLowerCase()}.`,
  });

  return user;
}
