"use client";

import { useQuery } from "@tanstack/react-query";

export interface Vendor {
  id: string;
  user_id: string;
  business_name: string;
  description: string | null;
  logo_url: string | null;
  is_verified: boolean;
  rating: string;
  createdAt: string;
  user?: {
    id: string;
    full_name: string;
    email: string;
  };
  services?: Array<{
    id: string;
    title: string;
    price: string;
    duration_minutes: number;
    is_active: boolean;
  }>;
}

interface VendorsResponse {
  data: Vendor[];
}

export function useVendors() {
  return useQuery<VendorsResponse>({
    queryKey: ["vendors"],
    queryFn: async () => {
      const res = await fetch("/api/v1/vendors");
      if (!res.ok) throw new Error("Failed to fetch vendors");
      return res.json();
    },
  });
}

export function useVendor(id: string) {
  return useQuery<{ data: Vendor }>({
    queryKey: ["vendor", id],
    queryFn: async () => {
      const res = await fetch(`/api/v1/vendors/${id}`);
      if (!res.ok) throw new Error("Failed to fetch vendor");
      return res.json();
    },
    enabled: !!id,
  });
}

export function useVendorProfile() {
  return useQuery<{ data: Vendor }>({
    queryKey: ["vendor-profile"],
    queryFn: async () => {
      const res = await fetch("/api/v1/vendors/profile");
      if (!res.ok) throw new Error("Failed to fetch vendor profile");
      return res.json();
    },
  });
}
