import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  getAuthenticatedSession,
  parsePagination,
  buildPaginatedResponse,
  validationError,
  internalError,
} from "@/lib/api-helpers";
import { createOrderSchema } from "@/lib/validators/orders";

// GET /api/v1/orders - List orders for the current user (or all for ADMIN)
export async function GET(request: NextRequest) {
  try {
    const { error: authError, session } = await getAuthenticatedSession();
    if (authError) return authError;

    const { searchParams } = new URL(request.url);
    const { cursor, take } = parsePagination(searchParams);
    const status = searchParams.get("status") || undefined;

    const where: Record<string, unknown> = {};

    // Admin can see all orders, users see only their own
    if (session!.user.role !== "ADMIN") {
      where.user_id = session!.user.id;
    }

    if (status) {
      where.status = status;
    }

    const orders = await prisma.order.findMany({
      where,
      take: take + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      orderBy: { createdAt: "desc" },
      include: {
        service: { select: { id: true, title: true } },
        vendor: { select: { id: true, business_name: true } },
        transaction: { select: { id: true, status: true, payment_method: true } },
      },
    });

    const serialized = orders.map((o) => ({
      ...o,
      total_amount: parseFloat(o.total_amount.toString()),
    }));

    return NextResponse.json(buildPaginatedResponse(serialized, take));
  } catch (error) {
    console.error("List orders error:", error);
    return internalError();
  }
}

// POST /api/v1/orders - Create order + transaction atomically (checkout)
export async function POST(request: NextRequest) {
  try {
    const { error: authError, session } = await getAuthenticatedSession();
    if (authError) return authError;

    const body = await request.json();
    const validation = createOrderSchema.safeParse(body);
    if (!validation.success) {
      const errors = validation.error.issues.map((i) => i.message).join(", ");
      return validationError(errors);
    }

    const { service_id, scheduled_at, notes, payment_method } = validation.data;

    // Get the service and verify it is active
    const service = await prisma.service.findUnique({
      where: { id: service_id },
      include: { vendor: { select: { id: true } } },
    });

    if (!service) {
      return validationError("Service not found");
    }

    if (!service.is_active) {
      return validationError("This service is not currently available");
    }

    // Simulate payment and create order atomically
    const gateway_ref = `mock_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;

    const result = await prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          user_id: session!.user.id,
          service_id: service.id,
          vendor_id: service.vendor.id,
          total_amount: service.price,
          scheduled_at: scheduled_at ? new Date(scheduled_at) : null,
          notes,
          status: "PENDING",
        },
      });

      const transaction = await tx.transaction.create({
        data: {
          order_id: order.id,
          payment_method,
          amount: service.price,
          currency: "USD",
          status: "COMPLETED",
          gateway_ref,
          paid_at: new Date(),
        },
      });

      // Update order status to CONFIRMED after successful payment
      const updatedOrder = await tx.order.update({
        where: { id: order.id },
        data: { status: "CONFIRMED" },
        include: {
          service: { select: { id: true, title: true } },
          vendor: { select: { id: true, business_name: true } },
        },
      });

      return { order: updatedOrder, transaction };
    });

    return NextResponse.json(
      {
        data: {
          ...result.order,
          total_amount: parseFloat(result.order.total_amount.toString()),
          transaction: {
            id: result.transaction.id,
            status: result.transaction.status,
            payment_method: result.transaction.payment_method,
            amount: parseFloat(result.transaction.amount.toString()),
            gateway_ref: result.transaction.gateway_ref,
            paid_at: result.transaction.paid_at,
          },
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create order error:", error);
    return internalError();
  }
}
