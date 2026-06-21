"use client";

import { useQuery } from "@tanstack/react-query";

export interface Service {
  id: string;
  title: string;
  description: string;
  price: string;
  duration_minutes: number;
  is_active: boolean;
  vendor_id: string;
  category_id: string;
  createdAt: string;
  vendor?: {
    id: string;
    business_name: string;
    rating: string;
    is_verified: boolean;
  };
  category?: {
    id: string;
    name: string;
    slug: string;
  };
}

interface ServicesResponse {
  data: Service[];
  pagination?: {
    total: number;
    hasMore: boolean;
    nextCursor: string | null;
  };
}

export function useServices(params?: { category?: string; search?: string }) {
  return useQuery<ServicesResponse>({
    queryKey: ["services", params],
    queryFn: async () => {
      const searchParams = new URLSearchParams();
      if (params?.category) searchParams.set("category", params.category);
      if (params?.search) searchParams.set("search", params.search);
      const url = `/api/v1/services${searchParams.toString() ? `?${searchParams.toString()}` : ""}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch services");
      return res.json();
    },
  });
}

export function useService(id: string) {
  return useQuery<{ data: Service }>({
    queryKey: ["service", id],
    queryFn: async () => {
      const res = await fetch(`/api/v1/services/${id}`);
      if (!res.ok) throw new Error("Failed to fetch service");
      return res.json();
    },
    enabled: !!id,
  });
}
