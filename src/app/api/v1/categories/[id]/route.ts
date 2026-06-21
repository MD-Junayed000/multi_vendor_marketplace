import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  getAuthenticatedSession,
  notFoundError,
  validationError,
  internalError,
  errorResponse,
} from "@/lib/api-helpers";
import { updateCategorySchema } from "@/lib/validators/categories";

// GET /api/v1/categories/:id - Get a single category (public)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const category = await prisma.category.findUnique({
      where: { id },
      include: {
        children: { select: { id: true, name: true, slug: true } },
        parent: { select: { id: true, name: true, slug: true } },
      },
    });

    if (!category) {
      return notFoundError("Category not found");
    }

    return NextResponse.json({ data: category });
  } catch (error) {
    console.error("Get category error:", error);
    return internalError();
  }
}

// PATCH /api/v1/categories/:id - Update a category (ADMIN only)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { error: authError, session } = await getAuthenticatedSession(["ADMIN"]);
    if (authError) return authError;

    const { id } = await params;
    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) {
      return notFoundError("Category not found");
    }

    const body = await request.json();
    const validation = updateCategorySchema.safeParse(body);
    if (!validation.success) {
      const errors = validation.error.issues.map((i) => i.message).join(", ");
      return validationError(errors);
    }

    const data = validation.data;

    // Check slug uniqueness if updating slug
    if (data.slug && data.slug !== existing.slug) {
      const duplicate = await prisma.category.findUnique({ where: { slug: data.slug } });
      if (duplicate) {
        return errorResponse(409, "Conflict", `A category with slug '${data.slug}' already exists`);
      }
    }

    // Validate parent_id if updating
    if (data.parent_id) {
      if (data.parent_id === id) {
        return validationError("A category cannot be its own parent");
      }
      const parent = await prisma.category.findUnique({ where: { id: data.parent_id } });
      if (!parent) {
        return validationError("Parent category not found");
      }
    }

    const category = await prisma.category.update({
      where: { id },
      data: data as Record<string, unknown>,
    });

    void session;

    return NextResponse.json({ data: category });
  } catch (error) {
    console.error("Update category error:", error);
    return internalError();
  }
}

// DELETE /api/v1/categories/:id - Delete a category (ADMIN only)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { error: authError, session } = await getAuthenticatedSession(["ADMIN"]);
    if (authError) return authError;

    const { id } = await params;
    const existing = await prisma.category.findUnique({
      where: { id },
      include: { services: { select: { id: true }, take: 1 }, children: { select: { id: true }, take: 1 } },
    });

    if (!existing) {
      return notFoundError("Category not found");
    }

    if (existing.children.length > 0) {
      return errorResponse(409, "Conflict", "Cannot delete category with child categories");
    }

    if (existing.services.length > 0) {
      return errorResponse(409, "Conflict", "Cannot delete category with associated services");
    }

    await prisma.category.delete({ where: { id } });

    void session;

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Delete category error:", error);
    return internalError();
  }
}
