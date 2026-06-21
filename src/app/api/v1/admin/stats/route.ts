import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  getAuthenticatedSession,
  internalError,
} from "@/lib/api-helpers";

// GET /api/v1/admin/stats - Get platform statistics (ADMIN only)
export async function GET() {
  try {
    const { error: authError } = await getAuthenticatedSession(["ADMIN"]);
    if (authError) return authError;

    const [
      totalUsers,
      totalVendors,
      totalServices,
      totalOrders,
      totalCategories,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.vendor.count(),
      prisma.service.count(),
      prisma.order.count(),
      prisma.category.count(),
    ]);

    const ordersByStatus = await prisma.order.groupBy({
      by: ["status"],
      _count: { id: true },
    });

    const revenueResult = await prisma.transaction.aggregate({
      where: { status: "COMPLETED" },
      _sum: { amount: true },
    });

    const totalRevenue = revenueResult._sum.amount
      ? parseFloat(revenueResult._sum.amount.toString())
      : 0;

    return NextResponse.json({
      data: {
        total_users: totalUsers,
        total_vendors: totalVendors,
        total_services: totalServices,
        total_orders: totalOrders,
        total_categories: totalCategories,
        total_revenue: totalRevenue,
        orders_by_status: ordersByStatus.reduce(
          (acc, item) => ({ ...acc, [item.status]: item._count.id }),
          {}
        ),
      },
    });
  } catch (error) {
    console.error("Admin stats error:", error);
    return internalError();
  }
}
