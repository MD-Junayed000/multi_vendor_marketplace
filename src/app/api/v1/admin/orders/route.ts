import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  getAuthenticatedSession,
  parsePagination,
  buildPaginatedResponse,
  internalError,
} from "@/lib/api-helpers";

// GET /api/v1/admin/orders - List all orders (ADMIN only)
export async function GET(request: NextRequest) {
  try {
    const { error: authError } = await getAuthenticatedSession(["ADMIN"]);
    if (authError) return authError;

    const { searchParams } = new URL(request.url);
    const { cursor, take } = parsePagination(searchParams);
    const status = searchParams.get("status") || undefined;
    const vendor_id = searchParams.get("vendor_id") || undefined;
    const user_id = searchParams.get("user_id") || undefined;

    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (vendor_id) where.vendor_id = vendor_id;
    if (user_id) where.user_id = user_id;

    const orders = await prisma.order.findMany({
      where,
      take: take + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { id: true, full_name: true, email: true } },
        service: { select: { id: true, title: true } },
        vendor: { select: { id: true, business_name: true } },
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
    console.error("Admin list orders error:", error);
    return internalError();
  }
}
