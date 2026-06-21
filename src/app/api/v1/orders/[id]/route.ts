import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  getAuthenticatedSession,
  notFoundError,
  forbiddenError,
  validationError,
  internalError,
} from "@/lib/api-helpers";
import { updateOrderStatusSchema } from "@/lib/validators/orders";

// GET /api/v1/orders/:id - Get a single order
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { error: authError, session } = await getAuthenticatedSession();
    if (authError) return authError;

    const { id } = await params;
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        service: { select: { id: true, title: true, price: true, duration_minutes: true } },
        vendor: { select: { id: true, business_name: true } },
        user: { select: { id: true, full_name: true, email: true } },
        transaction: true,
      },
    });

    if (!order) {
      return notFoundError("Order not found");
    }

    // Users can only see their own orders; vendors can see orders for their services; admin sees all
    const isOwner = order.user_id === session!.user.id;
    const isVendor = await prisma.vendor.findFirst({
      where: { id: order.vendor_id, user_id: session!.user.id },
    });
    const isAdmin = session!.user.role === "ADMIN";

    if (!isOwner && !isVendor && !isAdmin) {
      return forbiddenError("You do not have access to this order");
    }

    return NextResponse.json({
      data: {
        ...order,
        total_amount: parseFloat(order.total_amount.toString()),
        service: {
          ...order.service,
          price: parseFloat(order.service.price.toString()),
        },
        transaction: order.transaction
          ? {
              ...order.transaction,
              amount: parseFloat(order.transaction.amount.toString()),
            }
          : null,
      },
    });
  } catch (error) {
    console.error("Get order error:", error);
    return internalError();
  }
}

// PATCH /api/v1/orders/:id - Update order status (vendor or admin)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { error: authError, session } = await getAuthenticatedSession();
    if (authError) return authError;

    const { id } = await params;
    const order = await prisma.order.findUnique({
      where: { id },
      include: { vendor: { select: { user_id: true } } },
    });

    if (!order) {
      return notFoundError("Order not found");
    }

    const body = await request.json();
    const validation = updateOrderStatusSchema.safeParse(body);
    if (!validation.success) {
      const errors = validation.error.issues.map((i) => i.message).join(", ");
      return validationError(errors);
    }

    const { status } = validation.data;

    // Permission check:
    // - Vendors can update their own orders (CONFIRMED, IN_PROGRESS, COMPLETED, CANCELLED)
    // - Users can cancel their own pending orders
    // - Admin can update any order
    const isVendorOwner = order.vendor.user_id === session!.user.id;
    const isOrderOwner = order.user_id === session!.user.id;
    const isAdmin = session!.user.role === "ADMIN";

    if (!isVendorOwner && !isAdmin) {
      // Users can only cancel their own pending/confirmed orders
      if (isOrderOwner && status === "CANCELLED" && ["PENDING", "CONFIRMED"].includes(order.status)) {
        // Allow
      } else {
        return forbiddenError("You do not have permission to update this order");
      }
    }

    // Validate state transitions
    const validTransitions: Record<string, string[]> = {
      PENDING: ["CONFIRMED", "CANCELLED"],
      CONFIRMED: ["IN_PROGRESS", "CANCELLED"],
      IN_PROGRESS: ["COMPLETED", "CANCELLED"],
      COMPLETED: [],
      CANCELLED: [],
    };

    const allowed = validTransitions[order.status] || [];
    if (!allowed.includes(status)) {
      return validationError(
        `Cannot transition from ${order.status} to ${status}`
      );
    }

    const updated = await prisma.order.update({
      where: { id },
      data: { status },
      include: {
        service: { select: { id: true, title: true } },
        vendor: { select: { id: true, business_name: true } },
      },
    });

    return NextResponse.json({
      data: {
        ...updated,
        total_amount: parseFloat(updated.total_amount.toString()),
      },
    });
  } catch (error) {
    console.error("Update order error:", error);
    return internalError();
  }
}
