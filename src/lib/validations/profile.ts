import { z } from "zod";
import { httpUrlSchema } from "./shared";

export const updateProfileSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(100).optional(),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  country: z.string().trim().max(100).optional().or(z.literal("")),
  address: z.string().trim().max(500).optional().or(z.literal("")),
  bio: z.string().trim().max(1000).optional().or(z.literal("")),
  image: httpUrlSchema.optional().or(z.literal("")),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
