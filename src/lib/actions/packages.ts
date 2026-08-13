"use server";

import { revalidatePath } from "next/cache";
import { runAction } from "@/lib/actions/shared";
import {
  createPackage,
  updatePackage,
  setPackageActive,
  archivePackage,
  unarchivePackage,
  deletePackage,
} from "@/lib/services/packageService";
import type { PackageInput } from "@/lib/validations/package";

function revalidatePackages() {
  revalidatePath("/admin/packages");
  revalidatePath("/packages");
  revalidatePath("/dashboard/mining-packages");
}

export async function createPackageAction(input: PackageInput) {
  const result = await runAction(() => createPackage(input));
  if ("success" in result) revalidatePackages();
  return result;
}

export async function updatePackageAction(id: string, input: PackageInput) {
  const result = await runAction(() => updatePackage(id, input));
  if ("success" in result) revalidatePackages();
  return result;
}

export async function setPackageActiveAction(id: string, isActive: boolean) {
  const result = await runAction(() => setPackageActive(id, isActive));
  if ("success" in result) revalidatePackages();
  return result;
}

export async function archivePackageAction(id: string) {
  const result = await runAction(() => archivePackage(id));
  if ("success" in result) revalidatePackages();
  return result;
}

export async function unarchivePackageAction(id: string) {
  const result = await runAction(() => unarchivePackage(id));
  if ("success" in result) revalidatePackages();
  return result;
}

export async function deletePackageAction(id: string) {
  const result = await runAction(() => deletePackage(id));
  if ("success" in result) revalidatePackages();
  return result;
}
