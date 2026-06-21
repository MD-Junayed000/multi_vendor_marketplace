import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  getAuthenticatedSession,
  parsePagination,
  buildPaginatedResponse,
  validationError,
  internalError,
} from "@/lib/api-helpers";

// GET /api/v1/vendors/orders - List orders for the current vendor
export async function GET(request: NextRequest) {
  try {
    const { error: authError, session } = await getAuthenticatedSession(["VENDOR", "ADMIN"]);
    if (authError) return authError;

    const vendor = await prisma.vendor.findUnique({
      where: { user_id: session!.user.id },
    });

    if (!vendor) {
      return validationError("You must have a vendor profile to view vendor orders");
    }

    const { searchParams } = new URL(request.url);
    const { cursor, take } = parsePagination(searchParams);
    const status = searchParams.get("status") || undefined;

    const where: Record<string, unknown> = { vendor_id: vendor.id };
    if (status) {
      where.status = status;
    }

    const orders = await prisma.order.findMany({
      where,
      take: take + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { id: true, full_name: true, email: true } },
        service: { select: { id: true, title: true } },
        transaction: { select: { id: true, status: true, amount: true } },
      },
    });

    const serialized = orders.map((o) => ({
      ...o,
      total_amount: parseFloat(o.total_amount.toString()),
      transaction: o.transaction
        ? { ...o.transaction, amount: parseFloat(o.transaction.amount.toString()) }
        : null,
    }));

    return NextResponse.json(buildPaginatedResponse(serialized, take));
  } catch (error) {
    console.error("Vendor list orders error:", error);
    return internalError();
  }
}
