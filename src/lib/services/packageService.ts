import "server-only";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/authz";
import { NotFoundError, ConflictError } from "@/lib/errors";
import { packageSchema, type PackageInput } from "@/lib/validations/package";
import { logAudit } from "@/lib/services/auditService";
import type { Prisma } from "@/generated/prisma/client";

/** Public: only packages an admin has explicitly activated. Featured packages sort first. */
export async function listActivePackages() {
  return prisma.miningPackage.findMany({
    where: { isActive: true, isArchived: false },
    orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
  });
}

export async function getActivePackageById(id: string) {
  return prisma.miningPackage.findFirst({ where: { id, isActive: true, isArchived: false } });
}

/** Admin: every package regardless of active state. Archived packages are excluded unless includeArchived is set. */
export async function listAllPackages(params: { includeArchived?: boolean } = {}) {
  await requireAdmin();
  return prisma.miningPackage.findMany({
    where: params.includeArchived ? undefined : { isArchived: false },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });
}

export async function getPackageById(id: string) {
  await requireAdmin();
  const pkg = await prisma.miningPackage.findUnique({ where: { id } });
  if (!pkg) throw new NotFoundError("Package not found.");
  return pkg;
}

export async function createPackage(input: PackageInput) {
  const admin = await requireAdmin();
  const data = packageSchema.parse(input);

  const existing = await prisma.miningPackage.findUnique({ where: { slug: data.slug } });
  if (existing) throw new ConflictError("A package with this slug already exists.");

  const pkg = await prisma.miningPackage.create({
    data: {
      name: data.name,
      slug: data.slug,
      description: data.description || null,
      minAmount: data.minAmount,
      maxAmount: data.maxAmount,
      durationDays: data.durationDays,
      currency: data.currency,
      earningMethod: data.earningMethod ?? "NONE",
      earningSchedule: data.earningSchedule ?? "DAILY",
      fixedEarningAmount: data.fixedEarningAmount,
      dailyReturnRate: data.dailyReturnRate ?? null,
      config: data.config as Prisma.InputJsonValue,
      hashratePower: data.hashratePower || null,
      imageUrl: data.imageUrl || null,
      isActive: data.isActive ?? false,
      featured: data.featured ?? false,
    },
  });

  await logAudit({
    actorId: admin.id,
    action: "package.create",
    targetType: "MiningPackage",
    targetId: pkg.id,
    metadata: { name: pkg.name, slug: pkg.slug },
  });

  return pkg;
}

export async function updatePackage(id: string, input: PackageInput) {
  const admin = await requireAdmin();
  const data = packageSchema.parse(input);

  const existing = await prisma.miningPackage.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Package not found.");

  if (data.slug !== existing.slug) {
    const slugTaken = await prisma.miningPackage.findUnique({ where: { slug: data.slug } });
    if (slugTaken) throw new ConflictError("A package with this slug already exists.");
  }

  const pkg = await prisma.miningPackage.update({
    where: { id },
    data: {
      name: data.name,
      slug: data.slug,
      description: data.description || null,
      minAmount: data.minAmount,
      maxAmount: data.maxAmount,
      durationDays: data.durationDays,
      currency: data.currency,
      earningMethod: data.earningMethod ?? existing.earningMethod,
      earningSchedule: data.earningSchedule ?? existing.earningSchedule,
      fixedEarningAmount: data.fixedEarningAmount,
      dailyReturnRate: data.dailyReturnRate ?? null,
      config: data.config as Prisma.InputJsonValue,
      hashratePower: data.hashratePower || null,
      imageUrl: data.imageUrl || null,
      isActive: data.isActive ?? existing.isActive,
      featured: data.featured ?? existing.featured,
    },
  });

  await logAudit({
    actorId: admin.id,
    action: "package.update",
    targetType: "MiningPackage",
    targetId: pkg.id,
    metadata: { name: pkg.name, slug: pkg.slug },
  });

  return pkg;
}

export async function setPackageActive(id: string, isActive: boolean) {
  const admin = await requireAdmin();
  const pkg = await prisma.miningPackage.findUnique({ where: { id } });
  if (!pkg) throw new NotFoundError("Package not found.");
  if (pkg.isArchived) throw new ConflictError("This package is archived — unarchive it first.");

  const updated = await prisma.miningPackage.update({ where: { id }, data: { isActive } });

  await logAudit({
    actorId: admin.id,
    action: isActive ? "package.activate" : "package.deactivate",
    targetType: "MiningPackage",
    targetId: id,
  });

  return updated;
}

/** Admin: soft-deletes a package — hidden everywhere, blocks new investments, existing investments/earnings are untouched and keep displaying it. */
export async function archivePackage(id: string) {
  const admin = await requireAdmin();
  const pkg = await prisma.miningPackage.findUnique({ where: { id } });
  if (!pkg) throw new NotFoundError("Package not found.");

  const updated = await prisma.miningPackage.update({
    where: { id },
    data: { isArchived: true, isActive: false },
  });

  await logAudit({ actorId: admin.id, action: "package.archive", targetType: "MiningPackage", targetId: id });

  return updated;
}

/** Admin: restores an archived package. It stays inactive until explicitly reactivated. */
export async function unarchivePackage(id: string) {
  const admin = await requireAdmin();
  const pkg = await prisma.miningPackage.findUnique({ where: { id } });
  if (!pkg) throw new NotFoundError("Package not found.");

  const updated = await prisma.miningPackage.update({ where: { id }, data: { isArchived: false } });

  await logAudit({ actorId: admin.id, action: "package.unarchive", targetType: "MiningPackage", targetId: id });

  return updated;
}

/**
 * Admin: permanently removes a package. Only allowed when nothing
 * references it (Investment.packageId is a restrict-on-delete FK) — a
 * package with any investment history must be archived instead, never
 * deleted, so the earning/investment ledger never loses its target.
 */
export async function deletePackage(id: string) {
  const admin = await requireAdmin();
  const pkg = await prisma.miningPackage.findUnique({ where: { id } });
  if (!pkg) throw new NotFoundError("Package not found.");

  const investmentCount = await prisma.investment.count({ where: { packageId: id } });
  if (investmentCount > 0) {
    throw new ConflictError(
      `This package has ${investmentCount} investment(s) against it and can't be deleted — archive it instead.`,
    );
  }

  await prisma.miningPackage.delete({ where: { id } });

  await logAudit({
    actorId: admin.id,
    action: "package.delete",
    targetType: "MiningPackage",
    targetId: id,
    metadata: { name: pkg.name, slug: pkg.slug },
  });

  return { id };
}
