import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  getAuthenticatedSession,
  notFoundError,
  validationError,
  internalError,
  errorResponse,
} from "@/lib/api-helpers";
import {
  createVendorProfileSchema,
  updateVendorProfileSchema,
} from "@/lib/validators/vendors";

// GET /api/v1/vendors/profile - Get current vendor's profile
export async function GET() {
  try {
    const { error: authError, session } = await getAuthenticatedSession(["VENDOR", "ADMIN"]);
    if (authError) return authError;

    const vendor = await prisma.vendor.findUnique({
      where: { user_id: session!.user.id },
      include: {
        user: { select: { id: true, email: true, full_name: true } },
        _count: { select: { services: true, orders: true } },
      },
    });

    if (!vendor) {
      return notFoundError("Vendor profile not found");
    }

    return NextResponse.json({
      data: {
        ...vendor,
        rating: parseFloat(vendor.rating.toString()),
      },
    });
  } catch (error) {
    console.error("Get vendor profile error:", error);
    return internalError();
  }
}

// POST /api/v1/vendors/profile - Create vendor profile
export async function POST(request: NextRequest) {
  try {
    const { error: authError, session } = await getAuthenticatedSession(["VENDOR", "ADMIN"]);
    if (authError) return authError;

    // Check if vendor already exists
    const existing = await prisma.vendor.findUnique({
      where: { user_id: session!.user.id },
    });

    if (existing) {
      return errorResponse(409, "Conflict", "Vendor profile already exists");
    }

    const body = await request.json();
    const validation = createVendorProfileSchema.safeParse(body);
    if (!validation.success) {
      const errors = validation.error.issues.map((i) => i.message).join(", ");
      return validationError(errors);
    }

    const { business_name, description, logo_url } = validation.data;

    const vendor = await prisma.vendor.create({
      data: {
        user_id: session!.user.id,
        business_name,
        description,
        logo_url,
      },
    });

    return NextResponse.json(
      {
        data: {
          ...vendor,
          rating: parseFloat(vendor.rating.toString()),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create vendor profile error:", error);
    return internalError();
  }
}

// PATCH /api/v1/vendors/profile - Update vendor profile
export async function PATCH(request: NextRequest) {
  try {
    const { error: authError, session } = await getAuthenticatedSession(["VENDOR", "ADMIN"]);
    if (authError) return authError;

    const vendor = await prisma.vendor.findUnique({
      where: { user_id: session!.user.id },
    });

    if (!vendor) {
      return notFoundError("Vendor profile not found. Create one first.");
    }

    const body = await request.json();
    const validation = updateVendorProfileSchema.safeParse(body);
    if (!validation.success) {
      const errors = validation.error.issues.map((i) => i.message).join(", ");
      return validationError(errors);
    }

    const updated = await prisma.vendor.update({
      where: { id: vendor.id },
      data: validation.data as Record<string, unknown>,
    });

    return NextResponse.json({
      data: {
        ...updated,
        rating: parseFloat(updated.rating.toString()),
      },
    });
  } catch (error) {
    console.error("Update vendor profile error:", error);
    return internalError();
  }
}
