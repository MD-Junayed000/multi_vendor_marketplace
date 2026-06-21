import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  getAuthenticatedSession,
  parsePagination,
  buildPaginatedResponse,
  internalError,
} from "@/lib/api-helpers";

// GET /api/v1/admin/vendors - List all vendors (ADMIN only)
export async function GET(request: NextRequest) {
  try {
    const { error: authError } = await getAuthenticatedSession(["ADMIN"]);
    if (authError) return authError;

    const { searchParams } = new URL(request.url);
    const { cursor, take } = parsePagination(searchParams);
    const search = searchParams.get("search") || undefined;
    const verified = searchParams.get("verified");

    const where: Record<string, unknown> = {};
    if (search) {
      where.business_name = { contains: search, mode: "insensitive" };
    }
    if (verified === "true") {
      where.is_verified = true;
    } else if (verified === "false") {
      where.is_verified = false;
    }

    const vendors = await prisma.vendor.findMany({
      where,
      take: take + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { id: true, email: true, full_name: true } },
        _count: { select: { services: true, orders: true } },
      },
    });

    const serialized = vendors.map((v) => ({
      ...v,
      rating: parseFloat(v.rating.toString()),
    }));

    return NextResponse.json(buildPaginatedResponse(serialized, take));
  } catch (error) {
    console.error("Admin list vendors error:", error);
    return internalError();
  }
}
