"use client";

import { Shield, XCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminVendors, useVerifyVendor } from "@/hooks/use-admin";

export default function AdminVendorsPage() {
  const { data, isLoading } = useAdminVendors();
  const verifyVendor = useVerifyVendor();
  const vendors = data?.data ?? [];

  const handleVerify = async (id: string, verified: boolean) => {
    await verifyVendor.mutateAsync({ id, verified });
  };

  if (isLoading) {
    return (
      <div>
        <Skeleton className="mb-8 h-8 w-48" />
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Vendor Management</h1>
        <p className="mt-2 text-muted-foreground">
          Review and verify vendor accounts
        </p>
      </div>

      {vendors.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center">
            <p className="text-lg font-medium">No vendors registered</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {vendors.map((vendor) => (
            <Card key={vendor.id}>
              <CardContent className="flex items-center justify-between p-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                    <span className="text-lg font-semibold">
                      {vendor.business_name.charAt(0)}
                    </span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium">{vendor.business_name}</h3>
                      {vendor.is_verified && (
                        <Shield className="h-4 w-4 text-primary" />
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {vendor.user?.full_name} ({vendor.user?.email})
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Joined {new Date(vendor.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Badge
                    variant={vendor.is_verified ? "default" : "secondary"}
                  >
                    {vendor.is_verified ? "Verified" : "Pending"}
                  </Badge>
                  {!vendor.is_verified ? (
                    <Button
                      size="sm"
                      onClick={() => handleVerify(vendor.id, true)}
                      disabled={verifyVendor.isPending}
                    >
                      <Shield className="mr-1 h-3 w-3" />
                      Verify
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleVerify(vendor.id, false)}
                      disabled={verifyVendor.isPending}
                    >
                      <XCircle className="mr-1 h-3 w-3" />
                      Revoke
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
