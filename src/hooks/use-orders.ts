"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export interface Order {
  id: string;
  user_id: string;
  service_id: string;
  vendor_id: string;
  status: string;
  scheduled_at: string | null;
  total_amount: string;
  notes: string | null;
  createdAt: string;
  service?: {
    id: string;
    title: string;
    price: string;
  };
  vendor?: {
    id: string;
    business_name: string;
  };
  user?: {
    id: string;
    full_name: string;
    email: string;
  };
}

interface OrdersResponse {
  data: Order[];
  pagination?: {
    total: number;
    hasMore: boolean;
    nextCursor: string | null;
  };
}

export function useOrders() {
  return useQuery<OrdersResponse>({
    queryKey: ["orders"],
    queryFn: async () => {
      const res = await fetch("/api/v1/orders");
      if (!res.ok) throw new Error("Failed to fetch orders");
      return res.json();
    },
  });
}

export function useVendorOrders() {
  return useQuery<OrdersResponse>({
    queryKey: ["vendor-orders"],
    queryFn: async () => {
      const res = await fetch("/api/v1/vendors/orders");
      if (!res.ok) throw new Error("Failed to fetch vendor orders");
      return res.json();
    },
  });
}

export function useCreateOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      service_id: string;
      scheduled_at?: string;
      notes?: string;
      payment_method?: string;
    }) => {
      const res = await fetch("/api/v1/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_id: data.service_id,
          scheduled_at: data.scheduled_at,
          notes: data.notes,
          payment_method: data.payment_method || "credit_card",
        }),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.detail || "Failed to create order");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}

export function useUpdateOrderStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const res = await fetch(`/api/v1/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.detail || "Failed to update order");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["vendor-orders"] });
    },
  });
}
