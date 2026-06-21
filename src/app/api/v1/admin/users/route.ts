import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  getAuthenticatedSession,
  parsePagination,
  buildPaginatedResponse,
  internalError,
} from "@/lib/api-helpers";

// GET /api/v1/admin/users - List all users (ADMIN only)
export async function GET(request: NextRequest) {
  try {
    const { error: authError } = await getAuthenticatedSession(["ADMIN"]);
    if (authError) return authError;

    const { searchParams } = new URL(request.url);
    const { cursor, take } = parsePagination(searchParams);
    const search = searchParams.get("search") || undefined;
    const role = searchParams.get("role") || undefined;

    const where: Record<string, unknown> = {};
    if (search) {
      where.OR = [
        { email: { contains: search, mode: "insensitive" } },
        { full_name: { contains: search, mode: "insensitive" } },
      ];
    }
    if (role) {
      where.role = role;
    }

    const users = await prisma.user.findMany({
      where,
      take: take + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        email: true,
        full_name: true,
        role: true,
        avatar_url: true,
        is_active: true,
        createdAt: true,
        updatedAt: true,
        vendor: { select: { id: true, business_name: true, is_verified: true } },
      },
    });

    return NextResponse.json(buildPaginatedResponse(users, take));
  } catch (error) {
    console.error("Admin list users error:", error);
    return internalError();
  }
}
