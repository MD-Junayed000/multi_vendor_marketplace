import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  getAuthenticatedSession,
  parsePagination,
  buildPaginatedResponse,
  validationError,
  internalError,
} from "@/lib/api-helpers";

// GET /api/v1/vendors/services - List services for the current vendor
export async function GET(request: NextRequest) {
  try {
    const { error: authError, session } = await getAuthenticatedSession(["VENDOR", "ADMIN"]);
    if (authError) return authError;

    const vendor = await prisma.vendor.findUnique({
      where: { user_id: session!.user.id },
    });

    if (!vendor) {
      return validationError("You must have a vendor profile to view your services");
    }

    const { searchParams } = new URL(request.url);
    const { cursor, take } = parsePagination(searchParams);
    const is_active = searchParams.get("is_active");

    const where: Record<string, unknown> = { vendor_id: vendor.id };
    if (is_active === "true") {
      where.is_active = true;
    } else if (is_active === "false") {
      where.is_active = false;
    }

    const services = await prisma.service.findMany({
      where,
      take: take + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      orderBy: { createdAt: "desc" },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        _count: { select: { orders: true } },
      },
    });

    const serialized = services.map((s) => ({
      ...s,
      price: parseFloat(s.price.toString()),
    }));

    return NextResponse.json(buildPaginatedResponse(serialized, take));
  } catch (error) {
    console.error("Vendor list services error:", error);
    return internalError();
  }
}
