"use client";

import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

interface AdminOrder {
  id: string;
  status: string;
  total_amount: string;
  createdAt: string;
  user?: { full_name: string; email: string };
  service?: { title: string };
  vendor?: { business_name: string };
}

function getStatusVariant(status: string) {
  switch (status) {
    case "PENDING":
      return "secondary" as const;
    case "CONFIRMED":
    case "IN_PROGRESS":
      return "default" as const;
    case "COMPLETED":
      return "default" as const;
    case "CANCELLED":
      return "destructive" as const;
    default:
      return "outline" as const;
  }
}

export default function AdminOrdersPage() {
  const { data, isLoading } = useQuery<{ data: AdminOrder[] }>({
    queryKey: ["admin-orders"],
    queryFn: async () => {
      const res = await fetch("/api/v1/admin/orders");
      if (!res.ok) throw new Error("Failed to fetch orders");
      return res.json();
    },
  });

  const orders = data?.data ?? [];

  if (isLoading) {
    return (
      <div>
        <Skeleton className="mb-8 h-8 w-48" />
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold">All Orders</h1>
        <p className="mt-2 text-muted-foreground">
          View and manage all platform orders
        </p>
      </div>

      {orders.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center">
            <p className="text-lg font-medium">No orders yet</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Orders ({orders.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="pb-3 text-left font-medium text-muted-foreground">
                      Service
                    </th>
                    <th className="pb-3 text-left font-medium text-muted-foreground">
                      Customer
                    </th>
                    <th className="pb-3 text-left font-medium text-muted-foreground">
                      Vendor
                    </th>
                    <th className="pb-3 text-left font-medium text-muted-foreground">
                      Amount
                    </th>
                    <th className="pb-3 text-left font-medium text-muted-foreground">
                      Status
                    </th>
                    <th className="pb-3 text-left font-medium text-muted-foreground">
                      Date
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {orders.map((order) => (
                    <tr key={order.id}>
                      <td className="py-3 font-medium">
                        {order.service?.title || "N/A"}
                      </td>
                      <td className="py-3 text-muted-foreground">
                        {order.user?.full_name || "N/A"}
                      </td>
                      <td className="py-3 text-muted-foreground">
                        {order.vendor?.business_name || "N/A"}
                      </td>
                      <td className="py-3">
                        ${parseFloat(order.total_amount).toFixed(2)}
                      </td>
                      <td className="py-3">
                        <Badge variant={getStatusVariant(order.status)}>
                          {order.status}
                        </Badge>
                      </td>
                      <td className="py-3 text-muted-foreground">
                        {new Date(order.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
