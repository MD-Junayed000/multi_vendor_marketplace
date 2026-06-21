"use client";

import { Clock, CheckCircle, XCircle, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useVendorOrders, useUpdateOrderStatus } from "@/hooks/use-orders";

function getStatusBadgeVariant(status: string) {
  switch (status) {
    case "PENDING":
      return "secondary" as const;
    case "CONFIRMED":
      return "default" as const;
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

export default function VendorOrdersPage() {
  const { data: ordersData, isLoading } = useVendorOrders();
  const updateStatus = useUpdateOrderStatus();
  const orders = ordersData?.data ?? [];

  const handleStatusUpdate = async (id: string, status: string) => {
    await updateStatus.mutateAsync({ id, status });
  };

  if (isLoading) {
    return (
      <div>
        <Skeleton className="mb-8 h-8 w-48" />
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Received Orders</h1>
        <p className="mt-2 text-muted-foreground">
          Manage orders from your customers
        </p>
      </div>

      {orders.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center">
            <Clock className="mx-auto h-12 w-12 text-muted-foreground" />
            <p className="mt-4 text-lg font-medium">No orders yet</p>
            <p className="mt-2 text-sm text-muted-foreground">
              You will see customer orders here when they book your services
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Card key={order.id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg">
                      {order.service?.title || "Service"}
                    </CardTitle>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Customer: {order.user?.full_name || "Unknown"} (
                      {order.user?.email || ""})
                    </p>
                  </div>
                  <Badge variant={getStatusBadgeVariant(order.status)}>
                    {order.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="space-y-1 text-sm text-muted-foreground">
                    <p>
                      Amount: ${parseFloat(order.total_amount).toFixed(2)}
                    </p>
                    <p>
                      Ordered: {new Date(order.createdAt).toLocaleDateString()}
                    </p>
                    {order.scheduled_at && (
                      <p>
                        Scheduled:{" "}
                        {new Date(order.scheduled_at).toLocaleString()}
                      </p>
                    )}
                    {order.notes && <p>Notes: {order.notes}</p>}
                  </div>
                  <div className="flex gap-2">
                    {order.status === "PENDING" && (
                      <>
                        <Button
                          size="sm"
                          onClick={() =>
                            handleStatusUpdate(order.id, "CONFIRMED")
                          }
                          disabled={updateStatus.isPending}
                        >
                          <CheckCircle className="mr-1 h-3 w-3" />
                          Confirm
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() =>
                            handleStatusUpdate(order.id, "CANCELLED")
                          }
                          disabled={updateStatus.isPending}
                        >
                          <XCircle className="mr-1 h-3 w-3" />
                          Cancel
                        </Button>
                      </>
                    )}
                    {order.status === "CONFIRMED" && (
                      <Button
                        size="sm"
                        onClick={() =>
                          handleStatusUpdate(order.id, "IN_PROGRESS")
                        }
                        disabled={updateStatus.isPending}
                      >
                        <Play className="mr-1 h-3 w-3" />
                        Start
                      </Button>
                    )}
                    {order.status === "IN_PROGRESS" && (
                      <Button
                        size="sm"
                        onClick={() =>
                          handleStatusUpdate(order.id, "COMPLETED")
                        }
                        disabled={updateStatus.isPending}
                      >
                        <CheckCircle className="mr-1 h-3 w-3" />
                        Complete
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
