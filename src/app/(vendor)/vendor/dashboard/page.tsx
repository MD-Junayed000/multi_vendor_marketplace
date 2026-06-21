"use client";

import { Package, ShoppingCart, DollarSign, Star } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useVendorProfile } from "@/hooks/use-vendors";
import { useVendorServices } from "@/hooks/use-vendor-services";
import { useVendorOrders } from "@/hooks/use-orders";

export default function VendorDashboardPage() {
  const { data: profileData, isLoading: profileLoading } = useVendorProfile();
  const { data: servicesData, isLoading: servicesLoading } = useVendorServices();
  const { data: ordersData, isLoading: ordersLoading } = useVendorOrders();

  const vendor = profileData?.data;
  const services = servicesData?.data ?? [];
  const orders = ordersData?.data ?? [];

  const isLoading = profileLoading || servicesLoading || ordersLoading;

  const totalRevenue = orders
    .filter((o) => o.status === "COMPLETED")
    .reduce((sum, o) => sum + parseFloat(o.total_amount || "0"), 0);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Vendor Dashboard</h1>
        <p className="mt-2 text-muted-foreground">
          Welcome back, {vendor?.business_name || "Vendor"}
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Active Services
            </CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {services.filter((s) => s.is_active).length}
            </div>
            <p className="text-xs text-muted-foreground">
              of {services.length} total
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{orders.length}</div>
            <p className="text-xs text-muted-foreground">
              {orders.filter((o) => o.status === "PENDING").length} pending
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${totalRevenue.toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground">from completed orders</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Rating</CardTitle>
            <Star className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {vendor ? parseFloat(vendor.rating).toFixed(1) : "0.0"}
            </div>
            <p className="text-xs text-muted-foreground">average rating</p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Orders */}
      <div className="mt-8">
        <h2 className="mb-4 text-xl font-bold">Recent Orders</h2>
        {orders.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center">
              <ShoppingCart className="mx-auto h-12 w-12 text-muted-foreground" />
              <p className="mt-4 text-lg font-medium">No orders yet</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Orders will appear here when customers book your services
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {orders.slice(0, 5).map((order) => (
              <Card key={order.id}>
                <CardContent className="flex items-center justify-between p-4">
                  <div>
                    <p className="font-medium">
                      {order.service?.title || "Service"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {order.user?.full_name || "Customer"} &middot;{" "}
                      {new Date(order.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">
                      ${parseFloat(order.total_amount).toFixed(2)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {order.status}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
