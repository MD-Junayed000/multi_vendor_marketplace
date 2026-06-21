import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  getAuthenticatedSession,
  parsePagination,
  buildPaginatedResponse,
  validationError,
  internalError,
} from "@/lib/api-helpers";
import { createServiceSchema } from "@/lib/validators/services";

// GET /api/v1/services - List services (public)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const { cursor, take } = parsePagination(searchParams);
    const search = searchParams.get("search") || undefined;
    const category_id = searchParams.get("category_id") || undefined;
    const vendor_id = searchParams.get("vendor_id") || undefined;
    const min_price = searchParams.get("min_price");
    const max_price = searchParams.get("max_price");

    const where: Record<string, unknown> = { is_active: true };

    if (search) {
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ];
    }
    if (category_id) {
      where.category_id = category_id;
    }
    if (vendor_id) {
      where.vendor_id = vendor_id;
    }
    if (min_price || max_price) {
      where.price = {};
      if (min_price) (where.price as Record<string, unknown>).gte = parseFloat(min_price);
      if (max_price) (where.price as Record<string, unknown>).lte = parseFloat(max_price);
    }

    const services = await prisma.service.findMany({
      where,
      take: take + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      orderBy: { createdAt: "desc" },
      include: {
        vendor: { select: { id: true, business_name: true, rating: true } },
        category: { select: { id: true, name: true, slug: true } },
      },
    });

    // Convert Decimal fields to numbers for JSON serialization
    const serialized = services.map((s) => ({
      ...s,
      price: parseFloat(s.price.toString()),
      vendor: {
        ...s.vendor,
        rating: parseFloat(s.vendor.rating.toString()),
      },
    }));

    return NextResponse.json(buildPaginatedResponse(serialized, take));
  } catch (error) {
    console.error("List services error:", error);
    return internalError();
  }
}

// POST /api/v1/services - Create a service (VENDOR only)
export async function POST(request: NextRequest) {
  try {
    const { error: authError, session } = await getAuthenticatedSession(["VENDOR", "ADMIN"]);
    if (authError) return authError;

    const body = await request.json();
    const validation = createServiceSchema.safeParse(body);
    if (!validation.success) {
      const errors = validation.error.issues.map((i) => i.message).join(", ");
      return validationError(errors);
    }

    // Get vendor profile for the current user
    const vendor = await prisma.vendor.findUnique({
      where: { user_id: session!.user.id },
    });

    if (!vendor) {
      return validationError("You must have a vendor profile to create services");
    }

    // Verify category exists
    const category = await prisma.category.findUnique({
      where: { id: validation.data.category_id },
    });
    if (!category) {
      return validationError("Category not found");
    }

    const { category_id, title, description, price, duration_minutes, is_active } =
      validation.data;

    const service = await prisma.service.create({
      data: {
        vendor_id: vendor.id,
        category_id,
        title,
        description,
        price,
        duration_minutes,
        is_active: is_active ?? true,
      },
      include: {
        vendor: { select: { id: true, business_name: true } },
        category: { select: { id: true, name: true, slug: true } },
      },
    });

    return NextResponse.json(
      {
        data: {
          ...service,
          price: parseFloat(service.price.toString()),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create service error:", error);
    return internalError();
  }
}
