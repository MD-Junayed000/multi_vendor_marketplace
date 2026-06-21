import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { notFoundError, internalError } from "@/lib/api-helpers";

// GET /api/v1/vendors/:id - Get public vendor info
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const vendor = await prisma.vendor.findUnique({
      where: { id },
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

    if (!vendor) {
      return notFoundError("Vendor not found");
    }

    return NextResponse.json({
      data: {
        ...vendor,
        rating: parseFloat(vendor.rating.toString()),
      },
    });
  } catch (error) {
    console.error("Get vendor error:", error);
    return internalError();
  }
}
