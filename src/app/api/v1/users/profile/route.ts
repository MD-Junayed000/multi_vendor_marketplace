import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  getAuthenticatedSession,
  notFoundError,
  validationError,
  internalError,
} from "@/lib/api-helpers";
import { updateProfileSchema } from "@/lib/validators/users";

// GET /api/v1/users/profile - Get current user's profile
export async function GET() {
  try {
    const { error: authError, session } = await getAuthenticatedSession();
    if (authError) return authError;

    const user = await prisma.user.findUnique({
      where: { id: session!.user.id },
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
          select: { id: true, business_name: true, is_verified: true },
        },
      },
    });

    if (!user) {
      return notFoundError("User not found");
    }

    return NextResponse.json({ data: user });
  } catch (error) {
    console.error("Get profile error:", error);
    return internalError();
  }
}

// PATCH /api/v1/users/profile - Update current user's profile
export async function PATCH(request: NextRequest) {
  try {
    const { error: authError, session } = await getAuthenticatedSession();
    if (authError) return authError;

    const body = await request.json();
    const validation = updateProfileSchema.safeParse(body);
    if (!validation.success) {
      const errors = validation.error.issues.map((i) => i.message).join(", ");
      return validationError(errors);
    }

    const updated = await prisma.user.update({
      where: { id: session!.user.id },
      data: validation.data as Record<string, unknown>,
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
    console.error("Update profile error:", error);
    return internalError();
  }
}
