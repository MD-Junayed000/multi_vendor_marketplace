import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  errorResponse,
  getAuthenticatedSession,
  parsePagination,
  buildPaginatedResponse,
  validationError,
  internalError,
} from "@/lib/api-helpers";
import { createCategorySchema } from "@/lib/validators/categories";

// GET /api/v1/categories - List all categories (public)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const { cursor, take } = parsePagination(searchParams);
    const search = searchParams.get("search") || undefined;
    const parent_id = searchParams.get("parent_id") || undefined;

    const where: Record<string, unknown> = {};
    if (search) {
      where.name = { contains: search, mode: "insensitive" };
    }
    if (parent_id) {
      where.parent_id = parent_id;
    } else if (searchParams.has("root")) {
      where.parent_id = null;
    }

    const categories = await prisma.category.findMany({
      where,
      take: take + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      orderBy: { name: "asc" },
      include: { children: { select: { id: true, name: true, slug: true } } },
    });

    return NextResponse.json(buildPaginatedResponse(categories, take));
  } catch (error) {
    console.error("List categories error:", error);
    return internalError();
  }
}

// POST /api/v1/categories - Create a category (ADMIN only)
export async function POST(request: NextRequest) {
  try {
    const { error: authError, session } = await getAuthenticatedSession(["ADMIN"]);
    if (authError) return authError;

    const body = await request.json();
    const validation = createCategorySchema.safeParse(body);
    if (!validation.success) {
      const errors = validation.error.issues.map((i) => i.message).join(", ");
      return validationError(errors);
    }

    const { name, slug, icon, description, parent_id } = validation.data;

    // Check for duplicate slug
    const existing = await prisma.category.findUnique({ where: { slug } });
    if (existing) {
      return errorResponse(409, "Conflict", `A category with slug '${slug}' already exists`);
    }

    // Validate parent_id if provided
    if (parent_id) {
      const parent = await prisma.category.findUnique({ where: { id: parent_id } });
      if (!parent) {
        return validationError("Parent category not found");
      }
    }

    const category = await prisma.category.create({
      data: { name, slug, icon, description, parent_id },
    });

    void session; // used for auth check above

    return NextResponse.json({ data: category }, { status: 201 });
  } catch (error) {
    console.error("Create category error:", error);
    return internalError();
  }
}
