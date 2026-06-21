import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  getAuthenticatedSession,
  notFoundError,
  forbiddenError,
  conflictError,
  validationError,
  internalError,
} from "@/lib/api-helpers";
import { updateServiceSchema } from "@/lib/validators/services";

// GET /api/v1/services/:id - Get a single service (public)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const service = await prisma.service.findUnique({
      where: { id },
      include: {
        vendor: { select: { id: true, business_name: true, rating: true, is_verified: true } },
        category: { select: { id: true, name: true, slug: true } },
      },
    });

    if (!service) {
      return notFoundError("Service not found");
    }

    return NextResponse.json({
      data: {
        ...service,
        price: parseFloat(service.price.toString()),
        vendor: {
          ...service.vendor,
          rating: parseFloat(service.vendor.rating.toString()),
        },
      },
    });
  } catch (error) {
    console.error("Get service error:", error);
    return internalError();
  }
}

// PATCH /api/v1/services/:id - Update a service (owner VENDOR or ADMIN)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { error: authError, session } = await getAuthenticatedSession(["VENDOR", "ADMIN"]);
    if (authError) return authError;

    const { id } = await params;
    const service = await prisma.service.findUnique({
      where: { id },
      include: { vendor: { select: { user_id: true } } },
    });

    if (!service) {
      return notFoundError("Service not found");
    }

    // Only the owning vendor or an admin can update
    if (session!.user.role !== "ADMIN" && service.vendor.user_id !== session!.user.id) {
      return forbiddenError("You can only update your own services");
    }

    const body = await request.json();
    const validation = updateServiceSchema.safeParse(body);
    if (!validation.success) {
      const errors = validation.error.issues.map((i) => i.message).join(", ");
      return validationError(errors);
    }

    // Verify category exists if updating category_id
    if (validation.data.category_id) {
      const category = await prisma.category.findUnique({
        where: { id: validation.data.category_id },
      });
      if (!category) {
        return validationError("Category not found");
      }
    }

    const updated = await prisma.service.update({
      where: { id },
      data: validation.data,
      include: {
        vendor: { select: { id: true, business_name: true } },
        category: { select: { id: true, name: true, slug: true } },
      },
    });

    return NextResponse.json({
      data: {
        ...updated,
        price: parseFloat(updated.price.toString()),
      },
    });
  } catch (error) {
    console.error("Update service error:", error);
    return internalError();
  }
}

// DELETE /api/v1/services/:id - Delete a service (owner VENDOR or ADMIN)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { error: authError, session } = await getAuthenticatedSession(["VENDOR", "ADMIN"]);
    if (authError) return authError;

    const { id } = await params;
    const service = await prisma.service.findUnique({
      where: { id },
      include: { vendor: { select: { user_id: true } } },
    });

    if (!service) {
      return notFoundError("Service not found");
    }

    // Only the owning vendor or an admin can delete
    if (session!.user.role !== "ADMIN" && service.vendor.user_id !== session!.user.id) {
      return forbiddenError("You can only delete your own services");
    }

    // Check for existing orders referencing this service
    const orderCount = await prisma.order.count({
      where: { service_id: id },
    });

    if (orderCount > 0) {
      return conflictError(
        `Cannot delete service with ${orderCount} existing order(s). Consider deactivating it instead.`
      );
    }

    await prisma.service.delete({ where: { id } });

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Delete service error:", error);
    return internalError();
  }
}
