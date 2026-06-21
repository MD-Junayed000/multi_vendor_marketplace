import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  getAuthenticatedSession,
  notFoundError,
  internalError,
} from "@/lib/api-helpers";

// PATCH /api/v1/admin/vendors/:id/verify - Verify/unverify a vendor (ADMIN only)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { error: authError } = await getAuthenticatedSession(["ADMIN"]);
    if (authError) return authError;

    const { id } = await params;
    const vendor = await prisma.vendor.findUnique({ where: { id } });

    if (!vendor) {
      return notFoundError("Vendor not found");
    }

    const body = await request.json();
    const is_verified = body.is_verified === true;

    const updated = await prisma.vendor.update({
      where: { id },
      data: { is_verified },
      include: {
        user: { select: { id: true, email: true, full_name: true } },
      },
    });

    return NextResponse.json({
      data: {
        ...updated,
        rating: parseFloat(updated.rating.toString()),
      },
    });
  } catch (error) {
    console.error("Admin verify vendor error:", error);
    return internalError();
  }
}
