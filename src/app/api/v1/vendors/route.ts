import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { parsePagination, buildPaginatedResponse, internalError } from "@/lib/api-helpers";

// GET /api/v1/vendors - List vendors (public)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const { cursor, take } = parsePagination(searchParams);
    const search = searchParams.get("search") || undefined;

    const where: Record<string, unknown> = {};
    if (search) {
      where.business_name = { contains: search, mode: "insensitive" };
    }

    const vendors = await prisma.vendor.findMany({
      where,
      take: take + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        business_name: true,
        description: true,
        logo_url: true,
        is_verified: true,
        rating: true,
        createdAt: true,
        _count: { select: { services: true } },
      },
    });

    const serialized = vendors.map((v) => ({
      ...v,
      rating: parseFloat(v.rating.toString()),
    }));

    return NextResponse.json(buildPaginatedResponse(serialized, take));
  } catch (error) {
    console.error("List vendors error:", error);
    return internalError();
  }
}
