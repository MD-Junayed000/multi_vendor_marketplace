"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { Service } from "./use-services";

interface VendorServicesResponse {
  data: Service[];
}

export function useVendorServices() {
  return useQuery<VendorServicesResponse>({
    queryKey: ["vendor-services"],
    queryFn: async () => {
      const res = await fetch("/api/v1/vendors/services");
      if (!res.ok) throw new Error("Failed to fetch vendor services");
      return res.json();
    },
  });
}

export function useCreateService() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      title: string;
      description: string;
      price: number;
      duration_minutes: number;
      category_id: string;
    }) => {
      const res = await fetch("/api/v1/vendors/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.detail || "Failed to create service");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vendor-services"] });
    },
  });
}

export function useUpdateService() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      ...data
    }: {
      id: string;
      title?: string;
      description?: string;
      price?: number;
      duration_minutes?: number;
      category_id?: string;
      is_active?: boolean;
    }) => {
      const res = await fetch(`/api/v1/services/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.detail || "Failed to update service");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vendor-services"] });
    },
  });
}

export function useDeleteService() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/v1/services/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.detail || "Failed to delete service");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vendor-services"] });
    },
  });
}
