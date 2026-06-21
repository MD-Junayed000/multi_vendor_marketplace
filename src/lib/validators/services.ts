import { z } from "zod";

export const createServiceSchema = z.object({
  category_id: z.string().min(1, "Category is required"),
  title: z.string().min(1, "Title is required").max(200, "Title must be less than 200 characters"),
  description: z.string().min(1, "Description is required").max(2000, "Description must be less than 2000 characters"),
  price: z.number().positive("Price must be positive").max(999999.99, "Price too high"),
  duration_minutes: z.number().int().positive("Duration must be positive").max(10080, "Duration cannot exceed 7 days"),
  is_active: z.boolean().optional(),
});

export const updateServiceSchema = z.object({
  category_id: z.string().min(1).optional(),
  title: z.string().min(1).max(200).optional(),
  description: z.string().min(1).max(2000).optional(),
  price: z.number().positive().max(999999.99).optional(),
  duration_minutes: z.number().int().positive().max(10080).optional(),
  is_active: z.boolean().optional(),
});

export type CreateServiceInput = z.infer<typeof createServiceSchema>;
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>;
