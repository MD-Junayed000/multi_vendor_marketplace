import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { z } from "zod";
import {
  getAuthenticatedSession,
  notFoundError,
  validationError,
  internalError,
} from "@/lib/api-helpers";

const updateUserSchema = z.object({
  role: z.enum(["ADMIN", "VENDOR", "USER"]).optional(),
  is_active: z.boolean().optional(),
  full_name: z.string().min(2).max(100).optional(),
});

// GET /api/v1/admin/users/:id - Get a user (ADMIN only)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { error: authError } = await getAuthenticatedSession(["ADMIN"]);
    if (authError) return authError;

    const { id } = await params;
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        full_name: true,
        role: true,
        avatar_url: true,
        is_active: true,
        createdAt: true,
        updatedAt: true,
        vendor: {
          select: {
            id: true,
            business_name: true,
            is_verified: true,
            rating: true,
          },
        },
        _count: { select: { orders: true } },
      },
    });

    if (!user) {
      return notFoundError("User not found");
    }

    return NextResponse.json({
      data: {
        ...user,
        vendor: user.vendor
          ? { ...user.vendor, rating: parseFloat(user.vendor.rating.toString()) }
          : null,
      },
    });
  } catch (error) {
    console.error("Admin get user error:", error);
    return internalError();
  }
}

// PATCH /api/v1/admin/users/:id - Update a user (ADMIN only)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { error: authError } = await getAuthenticatedSession(["ADMIN"]);
    if (authError) return authError;

    const { id } = await params;
    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      return notFoundError("User not found");
    }

    const body = await request.json();
    const validation = updateUserSchema.safeParse(body);
    if (!validation.success) {
      const errors = validation.error.issues.map((i) => i.message).join(", ");
      return validationError(errors);
    }

    const updated = await prisma.user.update({
      where: { id },
      data: validation.data,
      select: {
        id: true,
        email: true,
        full_name: true,
        role: true,
        avatar_url: true,
        is_active: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({ data: updated });
  } catch (error) {
    console.error("Admin update user error:", error);
    return internalError();
  }
}

// DELETE /api/v1/admin/users/:id - Deactivate a user (ADMIN only)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { error: authError, session } = await getAuthenticatedSession(["ADMIN"]);
    if (authError) return authError;

    const { id } = await params;

    // Prevent self-deactivation
    if (id === session!.user.id) {
      return validationError("You cannot deactivate your own account");
    }

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      return notFoundError("User not found");
    }

    await prisma.user.update({
      where: { id },
      data: { is_active: false },
    });

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Admin deactivate user error:", error);
    return internalError();
  }
}
