"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export interface AdminStats {
  totalUsers: number;
  totalVendors: number;
  totalServices: number;
  totalOrders: number;
  totalRevenue: number;
  pendingVendors: number;
}

export interface AdminUser {
  id: string;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
  createdAt: string;
}

export function useAdminStats() {
  return useQuery<{ data: AdminStats }>({
    queryKey: ["admin-stats"],
    queryFn: async () => {
      const res = await fetch("/api/v1/admin/stats");
      if (!res.ok) throw new Error("Failed to fetch admin stats");
      return res.json();
    },
  });
}

export function useAdminUsers() {
  return useQuery<{ data: AdminUser[] }>({
    queryKey: ["admin-users"],
    queryFn: async () => {
      const res = await fetch("/api/v1/admin/users");
      if (!res.ok) throw new Error("Failed to fetch users");
      return res.json();
    },
  });
}

export function useAdminVendors() {
  return useQuery<{ data: Array<{ id: string; business_name: string; is_verified: boolean; user: { full_name: string; email: string }; createdAt: string }> }>({
    queryKey: ["admin-vendors"],
    queryFn: async () => {
      const res = await fetch("/api/v1/admin/vendors");
      if (!res.ok) throw new Error("Failed to fetch vendors");
      return res.json();
    },
  });
}

export function useVerifyVendor() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, verified }: { id: string; verified: boolean }) => {
      const res = await fetch(`/api/v1/admin/vendors/${id}/verify`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_verified: verified }),
      });
      if (!res.ok) throw new Error("Failed to verify vendor");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-vendors"] });
    },
  });
}

export function useUpdateUserRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, role }: { id: string; role: string }) => {
      const res = await fetch(`/api/v1/admin/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      if (!res.ok) throw new Error("Failed to update user role");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
  });
}
