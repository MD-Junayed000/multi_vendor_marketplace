import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  getAuthenticatedSession,
  notFoundError,
  forbiddenError,
  internalError,
} from "@/lib/api-helpers";

// GET /api/v1/transactions/:id - Get a single transaction
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { error: authError, session } = await getAuthenticatedSession();
    if (authError) return authError;

    const { id } = await params;
    const transaction = await prisma.transaction.findUnique({
      where: { id },
      include: {
        order: {
          select: {
            id: true,
            user_id: true,
            status: true,
            vendor_id: true,
            service: { select: { id: true, title: true } },
            vendor: { select: { id: true, business_name: true } },
          },
        },
      },
    });

    if (!transaction) {
      return notFoundError("Transaction not found");
    }

    // Permission: admin sees all, user sees their own, vendor sees their orders' transactions
    const isAdmin = session!.user.role === "ADMIN";
    const isOwner = transaction.order.user_id === session!.user.id;
    const isVendor = await prisma.vendor.findFirst({
      where: { id: transaction.order.vendor_id, user_id: session!.user.id },
    });

    if (!isAdmin && !isOwner && !isVendor) {
      return forbiddenError("You do not have access to this transaction");
    }

    return NextResponse.json({
      data: {
        ...transaction,
        amount: parseFloat(transaction.amount.toString()),
      },
    });
  } catch (error) {
    console.error("Get transaction error:", error);
    return internalError();
  }
}
