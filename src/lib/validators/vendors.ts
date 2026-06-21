import { z } from "zod";

export const createVendorProfileSchema = z.object({
  business_name: z
    .string()
    .min(2, "Business name must be at least 2 characters")
    .max(200, "Business name must be less than 200 characters"),
  description: z.string().max(2000, "Description must be less than 2000 characters").optional(),
  logo_url: z.string().url("Must be a valid URL").optional(),
});

export const updateVendorProfileSchema = z.object({
  business_name: z.string().min(2).max(200).optional(),
  description: z.string().max(2000).optional().nullable(),
  logo_url: z.string().url().optional().nullable(),
});

export type CreateVendorProfileInput = z.infer<typeof createVendorProfileSchema>;
export type UpdateVendorProfileInput = z.infer<typeof updateVendorProfileSchema>;
