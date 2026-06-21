import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  getAuthenticatedSession,
  parsePagination,
  buildPaginatedResponse,
  internalError,
} from "@/lib/api-helpers";

// GET /api/v1/transactions - List transactions for current user (or all for ADMIN)
export async function GET(request: NextRequest) {
  try {
    const { error: authError, session } = await getAuthenticatedSession();
    if (authError) return authError;

    const { searchParams } = new URL(request.url);
    const { cursor, take } = parsePagination(searchParams);
    const status = searchParams.get("status") || undefined;

    const where: Record<string, unknown> = {};

    // Admin sees all, users see only their transactions
    if (session!.user.role !== "ADMIN") {
      where.order = { user_id: session!.user.id };
    }

    if (status) {
      where.status = status;
    }

    const transactions = await prisma.transaction.findMany({
      where,
      take: take + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      orderBy: { createdAt: "desc" },
      include: {
        order: {
          select: {
            id: true,
            status: true,
            service: { select: { id: true, title: true } },
          },
        },
      },
    });

    const serialized = transactions.map((t) => ({
      ...t,
      amount: parseFloat(t.amount.toString()),
    }));

    return NextResponse.json(buildPaginatedResponse(serialized, take));
  } catch (error) {
    console.error("List transactions error:", error);
    return internalError();
  }
}
