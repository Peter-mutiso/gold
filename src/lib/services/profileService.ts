import "server-only";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/authz";
import { updateProfileSchema, type UpdateProfileInput } from "@/lib/validations/profile";

export async function getMyProfileWithUser() {
  const user = await requireUser();
  return prisma.user.findUniqueOrThrow({
    where: { id: user.id },
    include: { profile: true },
    omit: { passwordHash: true },
  });
}

export async function updateMyProfile(input: UpdateProfileInput) {
  const user = await requireUser();
  const data = updateProfileSchema.parse(input);

  const [updatedUser] = await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: {
        ...(data.name ? { name: data.name } : {}),
        image: data.image || null,
      },
    }),
    prisma.profile.upsert({
      where: { userId: user.id },
      update: {
        phone: data.phone || null,
        country: data.country || null,
        address: data.address || null,
        bio: data.bio || null,
      },
      create: {
        userId: user.id,
        phone: data.phone || null,
        country: data.country || null,
        address: data.address || null,
        bio: data.bio || null,
      },
    }),
  ]);

  return updatedUser;
}
