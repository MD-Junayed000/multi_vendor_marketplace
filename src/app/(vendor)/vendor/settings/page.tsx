"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useVendorProfile } from "@/hooks/use-vendors";

export default function VendorSettingsPage() {
  const { data: profileData, isLoading } = useVendorProfile();
  const vendor = profileData?.data;

  if (isLoading) {
    return (
      <div>
        <Skeleton className="mb-8 h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Vendor Settings</h1>
        <p className="mt-2 text-muted-foreground">
          View your vendor profile information
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profile Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium text-muted-foreground">
              Business Name
            </label>
            <p className="mt-1 text-lg">{vendor?.business_name || "N/A"}</p>
          </div>
          <div>
            <label className="text-sm font-medium text-muted-foreground">
              Description
            </label>
            <p className="mt-1">{vendor?.description || "No description set"}</p>
          </div>
          <div>
            <label className="text-sm font-medium text-muted-foreground">
              Verification Status
            </label>
            <div className="mt-1">
              {vendor?.is_verified ? (
                <Badge variant="default">Verified</Badge>
              ) : (
                <Badge variant="secondary">Pending Verification</Badge>
              )}
            </div>
          </div>
          <div>
            <label className="text-sm font-medium text-muted-foreground">
              Rating
            </label>
            <p className="mt-1">
              {vendor ? parseFloat(vendor.rating).toFixed(1) : "0.0"} / 5.0
            </p>
          </div>
          <div>
            <label className="text-sm font-medium text-muted-foreground">
              Member Since
            </label>
            <p className="mt-1">
              {vendor
                ? new Date(vendor.createdAt).toLocaleDateString()
                : "N/A"}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
