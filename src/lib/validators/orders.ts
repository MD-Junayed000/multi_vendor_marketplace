import { z } from "zod";

export const createOrderSchema = z.object({
  service_id: z.string().min(1, "Service is required"),
  scheduled_at: z.string().datetime().optional(),
  notes: z.string().max(1000, "Notes must be less than 1000 characters").optional(),
  payment_method: z.string().min(1, "Payment method is required").max(50),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(["CONFIRMED", "IN_PROGRESS", "COMPLETED", "CANCELLED"]),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
